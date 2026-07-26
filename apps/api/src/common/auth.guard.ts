import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { AccountStatus, UserRole } from '@prisma/client';
import { PrismaService } from '../modules/prisma.service';
import { IS_PUBLIC_KEY } from './auth.decorators';
import { AuthUser } from './auth.types';

interface AccessPayload {
  sub: string;
  email: string;
  role: UserRole;
  sid: string;
  type: 'access';
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext) {
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()])) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const token = request.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) throw new UnauthorizedException('Bearer access token is required');

    try {
      const payload = await this.jwtService.verifyAsync<AccessPayload>(token, {
        secret: this.config.get<string>('JWT_ACCESS_SECRET') ?? 'local-access-secret-change-me',
      });
      if (payload.type !== 'access') throw new Error('Invalid token type');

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
      if (!session) throw new Error('Session is not active');

      request.user = {
        id: session.user.id,
        email: session.user.email,
        role: session.user.role,
        sessionId: session.id,
      } satisfies AuthUser;
      return true;
    } catch {
      throw new UnauthorizedException('Access token is invalid or expired');
    }
  }
}
