import { Injectable, NotFoundException } from '@nestjs/common';
import { AccountStatus, Prisma, UserRole } from '@prisma/client';
import { AuthUser } from '../../common/auth.types';
import { PaginationDto } from '../../common/pagination.dto';
import { PrismaService } from '../prisma.service';
import { CreateTargetShopDto, UpdateTargetShopDto } from './target-shops.dto';

@Injectable()
export class TargetShopsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PaginationDto, actor: AuthUser) {
    const where: Prisma.TargetShopWhereInput =
      actor.role === UserRole.ADMIN ? {} : { userAssignments: { some: { userId: actor.id } } };
    const [items, total] = await Promise.all([
      this.prisma.targetShop.findMany({
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { createdAt: 'desc' },
        where,
      }),
      this.prisma.targetShop.count({ where }),
    ]);

    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async detail(id: string, actor: AuthUser) {
    const shop = await this.prisma.targetShop.findFirst({
      where: {
        id,
        ...(actor.role === UserRole.ADMIN ? {} : { userAssignments: { some: { userId: actor.id } } }),
      },
      include: {
        shopeeShops: { select: { id: true, shopeeShopId: true, region: true, name: true, status: true } },
        imagePresets: true,
        replacementRules: true,
        userAssignments: {
          select: { permission: true, user: { select: { id: true, email: true, fullName: true, role: true } } },
        },
      },
    });
    if (!shop) {
      throw new NotFoundException({
        code: 'TARGET_SHOP_NOT_FOUND',
        message: 'Target shop not found',
        details: { id },
      });
    }
    return shop;
  }

  async create(dto: CreateTargetShopDto, actor: AuthUser) {
    const shop = await this.prisma.targetShop.create({ data: { ...dto, createdById: actor.id } });
    await this.audit(actor.id, 'CREATE', shop.id, undefined, shop);
    return shop;
  }

  async update(id: string, dto: UpdateTargetShopDto, actor: AuthUser) {
    const before = await this.prisma.targetShop.findUnique({ where: { id } });
    if (!before) throw new NotFoundException('Target shop not found');
    const shop = await this.prisma.targetShop.update({ where: { id }, data: dto });
    await this.audit(actor.id, 'UPDATE', id, before, shop);
    return shop;
  }

  deactivate(id: string, actor: AuthUser) {
    return this.update(id, { status: AccountStatus.INACTIVE }, actor);
  }

  private audit(actorUserId: string, action: string, entityId: string, beforeJson?: object, afterJson?: object) {
    return this.prisma.auditLog.create({
      data: { actorUserId, action, entityType: 'TargetShop', entityId, beforeJson, afterJson },
    });
  }
}
