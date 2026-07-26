import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AccountStatus, User } from '@prisma/client';
import argon2 from 'argon2';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user || user.status !== AccountStatus.ACTIVE || !(await argon2.verify(user.passwordHash, password))) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
        details: {},
      });
    }

    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    const expiresAt = new Date(Date.now() + this.refreshTtlMs());
    const session = await this.prisma.authSession.create({
      data: { userId: user.id, refreshTokenHash: 'pending', expiresAt },
    });
    const tokens = await this.issueTokens(user, session.id);
    await this.prisma.authSession.update({
      where: { id: session.id },
      data: { refreshTokenHash: await argon2.hash(tokens.refreshToken) },
    });

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
    };
  }

  async refresh(refreshToken: string) {
    try {
      const payload = await this.jwtService.verifyAsync<{
        sub: string;
        sid: string;
        type: string;
      }>(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET') ?? 'local-refresh-secret-change-me',
      });
      if (payload.type !== 'refresh') throw new Error('Invalid token type');

      const session = await this.prisma.authSession.findFirst({
        where: {
          id: payload.sid,
          userId: payload.sub,
          revokedAt: null,
          expiresAt: { gt: new Date() },
          user: { status: AccountStatus.ACTIVE },
        },
        include: { user: true },
      });
      if (!session || !(await argon2.verify(session.refreshTokenHash, refreshToken))) {
        throw new Error('Refresh session is invalid');
      }

      const tokens = await this.issueTokens(session.user, session.id);
      await this.prisma.authSession.update({
        where: { id: session.id },
        data: {
          refreshTokenHash: await argon2.hash(tokens.refreshToken),
          expiresAt: new Date(Date.now() + this.refreshTtlMs()),
        },
      });
      return tokens;
    } catch {
      throw new UnauthorizedException('Refresh token is invalid or expired');
    }
  }

  async logout(sessionId: string) {
    await this.prisma.authSession.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { success: true };
  }

  async logoutAll(userId: string) {
    const result = await this.prisma.authSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { success: true, revokedSessions: result.count };
  }

  me(userId: string) {
    return this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        status: true,
        lastLoginAt: true,
        shopAssignments: {
          select: { permission: true, targetShop: { select: { id: true, name: true, internalCode: true } } },
        },
      },
    });
  }

  private issueTokens(user: User, sessionId: string) {
    const basePayload = { sub: user.id, email: user.email, role: user.role, sid: sessionId };
    return Promise.all([
      this.jwtService.signAsync(
        { ...basePayload, type: 'access' },
        {
          secret: this.configService.get<string>('JWT_ACCESS_SECRET') ?? 'local-access-secret-change-me',
          expiresIn: this.configService.get('JWT_ACCESS_EXPIRES_IN') ?? '15m',
        },
      ),
      this.jwtService.signAsync(
        { ...basePayload, type: 'refresh' },
        {
          secret: this.configService.get<string>('JWT_REFRESH_SECRET') ?? 'local-refresh-secret-change-me',
          expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_IN') ?? '30d',
        },
      ),
    ]).then(([accessToken, refreshToken]) => ({ accessToken, refreshToken }));
  }

  private refreshTtlMs() {
    const value = this.configService.get('JWT_REFRESH_EXPIRES_IN') ?? '30d';
    const match = /^(\d+)([dhm])$/.exec(value);
    if (!match) return 30 * 24 * 60 * 60 * 1000;
    const amount = Number(match[1]);
    return amount * ({ d: 86_400_000, h: 3_600_000, m: 60_000 }[match[2]] ?? 1);
  }
}
