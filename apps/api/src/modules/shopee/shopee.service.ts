import { InjectQueue } from '@nestjs/bullmq';
import { BadGatewayException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, ShopPermission, UserRole } from '@prisma/client';
import { queueNames } from '@workspace/config';
import { Queue } from 'bullmq';
import { AuthUser } from '../../common/auth.types';
import { PrismaService } from '../prisma.service';
import { CreateShopeeImportDto } from './shopee.dto';
import { ShopeeSignatureService } from './shopee-signature.service';
import { encryptToken } from './token-crypto';

@Injectable()
export class ShopeeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly signature: ShopeeSignatureService,
    @InjectQueue(queueNames.shopeeImport) private readonly importQueue: Queue,
  ) {}

  async createAuthorizeUrl(targetShopId: string, actor: AuthUser) {
    await this.assertManage(targetShopId, actor);
    return this.signature.createAuthorizeUrl(targetShopId);
  }

  async completeOAuth(code: string, shopId: string, state: string) {
    const targetShopId = this.parseState(state);
    await this.prisma.targetShop.findUniqueOrThrow({ where: { id: targetShopId } });
    const partnerId = Number(this.config.get('SHOPEE_PARTNER_ID'));
    const baseUrl = this.config.get<string>('SHOPEE_BASE_URL') ?? 'https://partner.shopeemobile.com';
    const path = '/api/v2/auth/token/get';
    const timestamp = Math.floor(Date.now() / 1000);
    const sign = this.signature.sign(path, timestamp);
    const response = await fetch(
      `${baseUrl}${path}?partner_id=${partnerId}&timestamp=${timestamp}&sign=${sign}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code, shop_id: Number(shopId), partner_id: partnerId }),
      },
    );
    const payload = (await response.json()) as Record<string, unknown>;
    if (!response.ok || payload.error) {
      throw new BadGatewayException({ code: 'SHOPEE_OAUTH_FAILED', details: payload });
    }
    const accessToken = String(payload.access_token ?? '');
    const refreshToken = String(payload.refresh_token ?? '');
    const expireIn = Number(payload.expire_in ?? 14_400);
    if (!accessToken || !refreshToken) throw new BadGatewayException('Shopee did not return tokens');
    const secret = this.config.get<string>('SHOPEE_TOKEN_ENCRYPTION_KEY');
    if (!secret) throw new BadGatewayException('SHOPEE_TOKEN_ENCRYPTION_KEY is required');

    const shop = await this.prisma.shopeeShop.upsert({
      where: { shopeeShopId: BigInt(shopId) },
      create: {
        targetShopId,
        shopeeShopId: BigInt(shopId),
        status: 'AUTHORIZED',
        authorizedAt: new Date(),
      },
      update: { targetShopId, status: 'AUTHORIZED', authorizedAt: new Date() },
    });
    await this.prisma.shopeeAuthToken.create({
      data: {
        shopeeShopId: shop.id,
        accessToken: encryptToken(accessToken, secret),
        refreshToken: encryptToken(refreshToken, secret),
        expiresAt: new Date(Date.now() + expireIn * 1000),
      },
    });
    return { authorized: true, targetShopId, shopeeShopId: shopId };
  }

  async createImport(dto: CreateShopeeImportDto, actor: AuthUser) {
    await this.assertManage(dto.targetShopId, actor);
    const sourceUrl = this.normalizeSourceUrl(dto.sourceUrl);
    const job = await this.prisma.importJob.create({
      data: {
        sourceType: dto.sourceShopId ? 'SHOP_ID' : 'SHOP_URL',
        sourceUrl,
        sourceShopId: dto.sourceShopId,
        targetShopId: dto.targetShopId,
        totalCount: dto.items?.length ?? 0,
        optionsJson: dto.items
          ? ({ providedItems: dto.items } as unknown as Prisma.InputJsonValue)
          : undefined,
        createdById: actor.id,
        items: dto.items?.length
          ? {
              create: dto.items.map((item) => ({
                itemType: 'PRODUCT',
                sourceUrl: `${sourceUrl}${sourceUrl.includes('?') ? '&' : '?'}item_id=${item.sourceProductId}`,
                sourceProductId: item.sourceProductId,
              })),
            }
          : undefined,
      },
    });
    await this.importQueue.add('import-shopee-shop', { importJobId: job.id });
    await this.prisma.auditLog.create({
      data: {
        actorUserId: actor.id,
        action: 'CREATE_IMPORT_JOB',
        entityType: 'ImportJob',
        entityId: job.id,
        afterJson: { sourceUrl, targetShopId: dto.targetShopId },
      },
    });
    return { queued: true, importJobId: job.id };
  }

  async importDetail(id: string, actor: AuthUser) {
    const job = await this.prisma.importJob.findUnique({
      where: { id },
      include: { items: { orderBy: { createdAt: 'asc' } } },
    });
    if (!job) throw new NotFoundException('Import job not found');
    await this.assertView(job.targetShopId, actor);
    return job;
  }

  private normalizeSourceUrl(source: string) {
    const value = source.trim();
    if (/^\d+$/.test(value)) return `https://shopee.vn/shop/${value}`;
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      throw new ForbiddenException('sourceUrl must be a Shopee shop URL or numeric shop_id');
    }
    if (!/(^|\.)shopee\.[a-z.]+$/i.test(url.hostname)) {
      throw new ForbiddenException('Only Shopee URLs are accepted');
    }
    return url.toString();
  }

  private parseState(state: string) {
    try {
      return this.signature.verifyState(state);
    } catch {
      throw new ForbiddenException('OAuth state is invalid');
    }
  }

  private async assertView(targetShopId: string, actor: AuthUser) {
    if (actor.role === UserRole.ADMIN) return;
    const assignment = await this.prisma.userShop.findUnique({
      where: { userId_targetShopId: { userId: actor.id, targetShopId } },
    });
    if (!assignment) throw new ForbiddenException('You do not have access to this shop');
  }

  private async assertManage(targetShopId: string, actor: AuthUser) {
    if (actor.role === UserRole.ADMIN) return;
    const assignment = await this.prisma.userShop.findUnique({
      where: { userId_targetShopId: { userId: actor.id, targetShopId } },
    });
    if (!assignment || assignment.permission !== ShopPermission.MANAGE) {
      throw new ForbiddenException('Manage permission is required for this shop');
    }
  }
}
