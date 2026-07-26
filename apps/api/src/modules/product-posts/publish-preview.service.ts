import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '@prisma/client';
import { buildShopeePublishPayload, ShopeePublishPreview } from '@workspace/shared-types';
import { access, readFile } from 'node:fs/promises';
import { isAbsolute, resolve, sep } from 'node:path';
import { AuthUser } from '../../common/auth.types';
import { PrismaService } from '../prisma.service';
import { ReadinessService } from './readiness.service';

@Injectable()
export class PublishPreviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly readiness: ReadinessService,
    private readonly config: ConfigService,
  ) {}

  async generate(productPostId: string, actor: AuthUser): Promise<ShopeePublishPreview> {
    const post = await this.findAccessible(productPostId, actor);
    const evaluation = this.readiness.evaluate(post);
    const { payload, warnings } = buildShopeePublishPayload(post);
    const shop = post.targetShop?.shopeeShops.find((entry) => entry.status === 'AUTHORIZED');
    const prices = post.variants.map((variant) => Number(variant.price ?? post.price));
    const validPrices = prices.filter((price) => Number.isFinite(price));
    const priceRange = validPrices.length
      ? { min: Math.min(...validPrices), max: Math.max(...validPrices) }
      : undefined;

    return {
      productPostId: post.id,
      generatedAt: new Date().toISOString(),
      sourceUpdatedAt: post.updatedAt.toISOString(),
      targetShop: {
        id: post.targetShop?.id,
        name: post.targetShop?.name,
        shopeeShopId: shop?.shopeeShopId.toString(),
        authorizationStatus: shop?.status ?? 'NOT_CONNECTED',
      },
      display: {
        title: post.title,
        description: post.description ?? '',
        price: Number(post.price ?? 0),
        priceRange: priceRange && priceRange.min !== priceRange.max ? priceRange : undefined,
        stock: post.variants.length
          ? post.variants.reduce((sum, variant) => sum + variant.stock, 0)
          : post.stock,
        images: post.images.map((image) => ({
          id: image.id,
          url: image.finalStorageKey ? `/product-posts/${post.id}/images/${image.id}/final` : undefined,
          width: image.width,
          height: image.height,
        })),
        variants: post.variants.map((variant) => ({
          id: variant.id,
          name: variant.name,
          sku: variant.sku,
          price: Number(variant.price ?? post.price ?? 0),
          stock: variant.stock,
        })),
        attributes: post.attributes.map((attribute) => ({
          name: attribute.attributeName,
          shopeeAttributeId: attribute.shopeeAttributeId,
          value: attribute.valueJson,
        })),
        categoryId: post.categoryId,
      },
      payload: {
        ...payload,
        image: {
          image_id_list: post.images
            .filter((image) => Boolean(image.finalStorageKey))
            .map((_, index) => `<uploaded-at-publish:${index + 1}>`),
        },
      },
      readiness: { status: evaluation.status, checks: evaluation.checks },
      warnings,
    };
  }

  async finalImage(productPostId: string, imageId: string, actor: AuthUser) {
    await this.findAccessible(productPostId, actor);
    const image = await this.prisma.productImage.findFirst({ where: { id: imageId, productPostId } });
    if (!image?.finalStorageKey) throw new NotFoundException('Final image not found');
    const root = resolve(this.config.get<string>('LOCAL_STORAGE_ROOT') ?? './storage');
    const candidate = isAbsolute(image.finalStorageKey)
      ? resolve(image.finalStorageKey)
      : resolve(root, image.finalStorageKey);
    if (candidate !== root && !candidate.startsWith(`${root}${sep}`)) {
      throw new ForbiddenException('Invalid image storage path');
    }
    await access(candidate);
    return { buffer: await readFile(candidate), filename: candidate };
  }

  private async findAccessible(id: string, actor: AuthUser) {
    const post = await this.prisma.productPost.findFirst({
      where: {
        id,
        ...(actor.role === UserRole.ADMIN
          ? {}
          : { targetShop: { userAssignments: { some: { userId: actor.id } } } }),
      },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        variants: true,
        attributes: true,
        targetShop: { include: { shopeeShops: true } },
      },
    });
    if (!post) throw new NotFoundException('Product post not found');
    return post;
  }
}
