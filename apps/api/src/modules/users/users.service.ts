import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AccountStatus } from '@prisma/client';
import argon2 from 'argon2';
import { AuthUser } from '../../common/auth.types';
import { PaginationDto } from '../../common/pagination.dto';
import { PrismaService } from '../prisma.service';
import { AssignShopDto, CreateUserDto, UpdateUserDto } from './users.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async list(query: PaginationDto) {
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
          shopAssignments: {
            select: { permission: true, targetShop: { select: { id: true, name: true, internalCode: true } } },
          },
        },
      }),
      this.prisma.user.count(),
    ]);

    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async detail(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
        shopAssignments: { include: { targetShop: true } },
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async create(dto: CreateUserDto, actor: AuthUser) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (exists) throw new ConflictException('Email already exists');
    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        fullName: dto.fullName,
        passwordHash: await argon2.hash(dto.password),
        role: dto.role,
      },
    });
    await this.audit(actor.id, 'CREATE', user.id, undefined, { email: user.email, role: user.role });
    return this.detail(user.id);
  }

  async update(id: string, dto: UpdateUserDto, actor: AuthUser) {
    const before = await this.prisma.user.findUnique({ where: { id } });
    if (!before) throw new NotFoundException('User not found');
    const data = {
      email: dto.email?.toLowerCase(),
      fullName: dto.fullName,
      passwordHash: dto.password ? await argon2.hash(dto.password) : undefined,
      role: dto.role,
      status: dto.status,
    };
    await this.prisma.user.update({ where: { id }, data });
    if (dto.status === AccountStatus.INACTIVE) {
      await this.prisma.authSession.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    await this.audit(actor.id, 'UPDATE', id, before, { ...data, passwordHash: data.passwordHash ? '[changed]' : undefined });
    return this.detail(id);
  }

  async deactivate(id: string, actor: AuthUser) {
    if (id === actor.id) throw new ConflictException('You cannot deactivate your own account');
    return this.update(id, { status: AccountStatus.INACTIVE }, actor);
  }

  async assignShop(userId: string, dto: AssignShopDto, actor: AuthUser) {
    await Promise.all([this.detail(userId), this.prisma.targetShop.findUniqueOrThrow({ where: { id: dto.targetShopId } })]);
    const assignment = await this.prisma.userShop.upsert({
      where: { userId_targetShopId: { userId, targetShopId: dto.targetShopId } },
      create: { userId, targetShopId: dto.targetShopId, permission: dto.permission },
      update: { permission: dto.permission },
    });
    await this.audit(actor.id, 'ASSIGN_SHOP', userId, undefined, assignment);
    return assignment;
  }

  async unassignShop(userId: string, targetShopId: string, actor: AuthUser) {
    const result = await this.prisma.userShop.deleteMany({ where: { userId, targetShopId } });
    await this.audit(actor.id, 'UNASSIGN_SHOP', userId, { targetShopId }, undefined);
    return { success: result.count > 0 };
  }

  private audit(actorUserId: string, action: string, entityId: string, beforeJson?: object, afterJson?: object) {
    return this.prisma.auditLog.create({
      data: { actorUserId, action, entityType: 'User', entityId, beforeJson, afterJson },
    });
  }
}
