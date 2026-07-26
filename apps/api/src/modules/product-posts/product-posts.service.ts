import { InjectQueue } from '@nestjs/bullmq';
import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, ProductPostStatus, ReviewStatus, ShopPermission, UserRole } from '@prisma/client';
import { queueNames } from '@workspace/config';
import { buildShopeePublishPayload } from '@workspace/shared-types';
import { Queue } from 'bullmq';
import { PaginationDto } from '../../common/pagination.dto';
import { AuthUser } from '../../common/auth.types';
import { PrismaService } from '../prisma.service';
import {
  CreateProductPostDto,
  PublishProductPostDto,
  ReviewProductPostDto,
  UpdateProductPostDto,
} from './product-posts.dto';
import { ReadinessService } from './readiness.service';

@Injectable()
export class ProductPostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly readinessService: ReadinessService,
    @InjectQueue(queueNames.shopeePublish) private readonly publishQueue: Queue,
  ) {}

  async list(query: PaginationDto, actor: AuthUser) {
    const where: Prisma.ProductPostWhereInput =
      actor.role === UserRole.ADMIN
        ? {}
        : { targetShop: { userAssignments: { some: { userId: actor.id } } } };
    const [items, total] = await Promise.all([
      this.prisma.productPost.findMany({
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { updatedAt: 'desc' },
        where,
        include: { targetShop: true, images: { orderBy: { sortOrder: 'asc' }, take: 1 } },
      }),
      this.prisma.productPost.count({ where }),
    ]);

    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async detail(id: string, actor: AuthUser) {
    const post = await this.prisma.productPost.findFirst({
      where: {
        id,
        ...(actor.role === UserRole.ADMIN
          ? {}
          : { targetShop: { userAssignments: { some: { userId: actor.id } } } }),
      },
      include: {
        targetShop: {
          include: {
            shopeeShops: {
              select: { id: true, shopeeShopId: true, name: true, status: true },
            },
          },
        },
        images: { orderBy: { sortOrder: 'asc' } },
        readinessChecks: true,
        rawSnapshot: true,
        variants: true,
        attributes: true,
        revisions: { orderBy: { version: 'desc' }, take: 10 },
        reviewedBy: { select: { id: true, fullName: true, email: true } },
      },
    });
    if (!post) {
      throw new NotFoundException({
        code: 'PRODUCT_POST_NOT_FOUND',
        message: 'Product post not found',
        details: { id },
      });
    }
    return post;
  }

  async create(dto: CreateProductPostDto, actor: AuthUser) {
    if (dto.targetShopId) await this.assertManageAccess(dto.targetShopId, actor);
    const post = await this.prisma.productPost.create({
      data: {
        title: dto.title,
        normalizedTitle: dto.title.trim().toLowerCase(),
        description: dto.description,
        targetShopId: dto.targetShopId,
        price: dto.price,
        stock: dto.stock ?? 0,
        categoryId: dto.categoryId,
        status: ProductPostStatus.DRAFT,
        createdById: actor.id,
        updatedById: actor.id,
        variants: dto.variants?.length ? { create: dto.variants } : undefined,
        attributes: dto.attributes?.length
          ? {
              create: dto.attributes.map((attribute) => ({
                ...attribute,
                valueJson: attribute.valueJson as Prisma.InputJsonValue,
              })),
            }
          : undefined,
      },
    });
    await this.createRevision(post.id, actor.id);
    await this.audit(actor.id, 'CREATE', post.id, undefined, post);
    return this.detail(post.id, actor);
  }

  async update(id: string, dto: UpdateProductPostDto, actor: AuthUser) {
    const before = await this.detail(id, actor);
    const targetShopId = dto.targetShopId ?? before.targetShopId;
    if (targetShopId) await this.assertManageAccess(targetShopId, actor);
    await this.prisma.$transaction(async (tx) => {
      await tx.productPost.update({
        where: { id },
        data: {
          title: dto.title,
          normalizedTitle: dto.title.trim().toLowerCase(),
          description: dto.description,
          targetShopId: dto.targetShopId,
          price: dto.price,
          stock: dto.stock,
          categoryId: dto.categoryId,
          updatedById: actor.id,
          reviewStatus: ReviewStatus.PENDING,
          status: ProductPostStatus.DRAFT,
          variants: dto.variants
            ? { deleteMany: {}, create: dto.variants }
            : undefined,
          attributes: dto.attributes
            ? {
                deleteMany: {},
                create: dto.attributes.map((attribute) => ({
                  ...attribute,
                  valueJson: attribute.valueJson as Prisma.InputJsonValue,
                })),
              }
            : undefined,
        },
      });
    });
    await this.createRevision(id, actor.id);
    await this.audit(actor.id, 'UPDATE', id, before as object, dto);
    return this.detail(id, actor);
  }

  async copy(id: string, actor: AuthUser) {
    const source = await this.detail(id, actor);
    if (source.targetShopId) await this.assertManageAccess(source.targetShopId, actor);
    const copied = await this.prisma.productPost.create({
      data: {
        title: `${source.title} (Copy)`,
        normalizedTitle: `${source.normalizedTitle ?? source.title.toLowerCase()} copy`,
        description: source.description,
        targetShopId: source.targetShopId,
        categoryId: source.categoryId,
        price: source.price,
        currency: source.currency,
        stock: source.stock,
        status: ProductPostStatus.DRAFT,
        sourcePlatform: source.sourcePlatform,
        sourceShopId: source.sourceShopId,
        sourceShopName: source.sourceShopName,
        sourceProductId: source.sourceProductId,
        sourceUrl: source.sourceUrl,
        importOrigin: source.importOrigin,
        rawSnapshotId: source.rawSnapshotId,
        createdById: actor.id,
        updatedById: actor.id,
        variants: {
          create: source.variants.map(({ name, sku, price, stock, shopeeModelId }) => ({
            name, sku, price, stock, shopeeModelId,
          })),
        },
        attributes: {
          create: source.attributes.map(({ attributeName, shopeeAttributeId, valueJson }) => ({
            attributeName, shopeeAttributeId, valueJson: valueJson as Prisma.InputJsonValue,
          })),
        },
        images: {
          create: source.images.map(
            ({ originalUrl, originalStorageKey, processedStorageKey, finalStorageKey, sortOrder, imageHash, width, height, status }) => ({
              originalUrl, originalStorageKey, processedStorageKey, finalStorageKey, sortOrder, imageHash, width, height, status,
            }),
          ),
        },
      },
    });
    await this.createRevision(copied.id, actor.id);
    await this.audit(actor.id, 'COPY', copied.id, { sourceId: id }, copied);
    return this.detail(copied.id, actor);
  }

  async archive(id: string, actor: AuthUser) {
    const post = await this.detail(id, actor);
    if (post.targetShopId) await this.assertManageAccess(post.targetShopId, actor);
    await this.prisma.productPost.update({
      where: { id },
      data: { status: ProductPostStatus.ARCHIVED, archivedAt: new Date(), updatedById: actor.id },
    });
    await this.audit(actor.id, 'ARCHIVE', id, post as object, { status: ProductPostStatus.ARCHIVED });
    return { success: true };
  }

  async review(id: string, dto: ReviewProductPostDto, actor: AuthUser) {
    const post = await this.detail(id, actor);
    if (!post.targetShopId) throw new ForbiddenException('A target shop is required before review');
    await this.assertManageAccess(post.targetShopId, actor);
    const updated = await this.prisma.productPost.update({
      where: { id },
      data: {
        reviewStatus: dto.status,
        reviewNote: dto.note,
        reviewedAt: new Date(),
        reviewedById: actor.id,
        status: dto.status === ReviewStatus.APPROVED
          ? ProductPostStatus.REVIEW_REQUIRED
          : ProductPostStatus.DRAFT,
      },
    });
    await this.audit(actor.id, 'REVIEW', id, { reviewStatus: post.reviewStatus }, dto);
    return updated;
  }

  async runReadiness(id: string, actor: AuthUser) {
    const post = await this.detail(id, actor);
    if (post.targetShopId) await this.assertViewAccess(post.targetShopId, actor);
    return this.readinessService.runForProduct(id);
  }

  async queueSinglePublish(id: string, dto: PublishProductPostDto, actor: AuthUser) {
    const accessible = await this.detail(id, actor);
    if (accessible.targetShopId) await this.assertManageAccess(accessible.targetShopId, actor);
    if (dto.sourceUpdatedAt && accessible.updatedAt.toISOString() !== new Date(dto.sourceUpdatedAt).toISOString()) {
      return {
        queued: false,
        code: 'PREVIEW_STALE',
        message: 'Product post changed after preview was generated. Refresh preview before publishing.',
      };
    }
    const readiness = await this.readinessService.runForProduct(id);
    if (readiness.status !== 'PASSED') {
      return {
        queued: false,
        code: 'READINESS_CHECK_FAILED',
        message: 'Product post must pass readiness checks before publishing',
        readiness,
      };
    }

    const post = accessible;
    const prepared = buildShopeePublishPayload(post);
    const blockingWarnings = prepared.warnings.filter((warning) => warning.severity === 'ERROR');
    if (blockingWarnings.length) {
      return {
        queued: false,
        code: 'PUBLISH_PAYLOAD_INVALID',
        message: 'Publish payload contains blocking validation errors',
        warnings: blockingWarnings,
      };
    }
    const shopeeShop = post.targetShop?.shopeeShops.find((shop) => shop.status === 'AUTHORIZED');
    const job = await this.prisma.publishJob.create({
      data: {
        targetShopId: post.targetShopId!,
        shopeeShopId: shopeeShop?.id,
        createdById: actor.id,
        totalCount: 1,
        optionsJson: {
          sourceUpdatedAt: post.updatedAt.toISOString(),
          previewConfirmedAt: new Date().toISOString(),
        },
        items: {
          create: {
            productPostId: id,
            requestJson: JSON.parse(JSON.stringify(prepared.payload)),
          },
        },
      },
      include: { items: true },
    });

    await this.publishQueue.add('publish-single-product-post', {
      publishJobId: job.id,
      productPostId: id,
    });

    return { queued: true, publishJobId: job.id };
  }

  private async assertViewAccess(targetShopId: string, actor: AuthUser) {
    if (actor.role === UserRole.ADMIN) return;
    const assignment = await this.prisma.userShop.findUnique({
      where: { userId_targetShopId: { userId: actor.id, targetShopId } },
    });
    if (!assignment) throw new ForbiddenException('You do not have access to this shop');
  }

  private async assertManageAccess(targetShopId: string, actor: AuthUser) {
    if (actor.role === UserRole.ADMIN) return;
    const assignment = await this.prisma.userShop.findUnique({
      where: { userId_targetShopId: { userId: actor.id, targetShopId } },
    });
    if (!assignment || assignment.permission !== ShopPermission.MANAGE) {
      throw new ForbiddenException('Manage permission is required for this shop');
    }
  }

  private async createRevision(productPostId: string, createdById: string) {
    const post = await this.prisma.productPost.findUniqueOrThrow({
      where: { id: productPostId },
      include: { variants: true, attributes: true, images: true },
    });
    const last = await this.prisma.postRevision.findFirst({
      where: { productPostId },
      orderBy: { version: 'desc' },
      select: { version: true },
    });
    return this.prisma.postRevision.create({
      data: {
        productPostId,
        version: (last?.version ?? 0) + 1,
        contentJson: JSON.parse(JSON.stringify(post)),
        createdById,
      },
    });
  }

  private audit(actorUserId: string, action: string, entityId: string, beforeJson?: object, afterJson?: object) {
    return this.prisma.auditLog.create({
      data: {
        actorUserId,
        action,
        entityType: 'ProductPost',
        entityId,
        beforeJson: beforeJson ? JSON.parse(JSON.stringify(beforeJson)) : undefined,
        afterJson: afterJson ? JSON.parse(JSON.stringify(afterJson)) : undefined,
      },
    });
  }
}
