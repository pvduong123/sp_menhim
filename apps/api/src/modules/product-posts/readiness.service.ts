import { Injectable, NotFoundException } from '@nestjs/common';
import { ReadinessStatus } from '@prisma/client';
import { PrismaService } from '../prisma.service';

@Injectable()
export class ReadinessService {
  constructor(private readonly prisma: PrismaService) {}

  evaluate(post: {
    reviewStatus: string;
    title: string;
    description?: string | null;
    price: unknown;
    stock: number;
    targetShopId?: string | null;
    status: string;
    images: Array<{ finalStorageKey?: string | null }>;
    variants: Array<{ price: unknown; stock: number }>;
    categoryId?: string | null;
    targetShop?: { shopeeShops: Array<{ status: string }> } | null;
  }) {
    const checks = [
      {
        code: 'REVIEW_APPROVED',
        passed: post.reviewStatus === 'APPROVED',
        message: 'Product post must be approved by a reviewer.',
      },
      {
        code: 'CONTENT_COMPLETE',
        passed: Boolean(post.title.trim() && post.description?.trim()),
        message: 'Product title and description are required.',
      },
      {
        code: 'PRICE_STOCK_VALID',
        passed:
          post.variants.length > 0
            ? post.variants.every((variant) => Number(variant.price ?? post.price) > 0 && variant.stock >= 0)
            : Number(post.price) > 0 && post.stock >= 0,
        message: 'Price must be greater than zero and stock cannot be negative.',
      },
      {
        code: 'TARGET_SHOP_SELECTED',
        passed: Boolean(post.targetShopId),
        message: 'Target shop is required before publish.',
      },
      {
        code: 'SHOPEE_AUTHORIZED',
        passed: Boolean(post.targetShop?.shopeeShops.some((shop) => shop.status === 'AUTHORIZED')),
        message: 'Target shop must be authorized with Shopee Open Platform.',
      },
      {
        code: 'FINAL_IMAGES_READY',
        passed: post.images.length > 0 && post.images.every((image) => Boolean(image.finalStorageKey)),
        message: 'Every product image must have a final publish image.',
      },
      {
        code: 'CATEGORY_SELECTED',
        passed: Boolean(post.categoryId),
        message: 'Shopee category is required before publish.',
      },
    ];
    const failedChecks = checks.filter((check) => !check.passed);
    return {
      status: failedChecks.length === 0 ? ReadinessStatus.PASSED : ReadinessStatus.FAILED,
      checks,
      failedChecks,
    };
  }

  async runForProduct(productPostId: string) {
    const post = await this.prisma.productPost.findUnique({
      where: { id: productPostId },
      include: { images: true, variants: true, attributes: true, targetShop: { include: { shopeeShops: true } } },
    });
    if (!post) {
      throw new NotFoundException({
        code: 'PRODUCT_POST_NOT_FOUND',
        message: 'Product post not found',
        details: { productPostId },
      });
    }

    const evaluation = this.evaluate(post);
    const { checks, failedChecks, status } = evaluation;

    await Promise.all(
      checks.map((check) =>
        this.prisma.readinessCheck.upsert({
          where: {
            productPostId_checkCode: {
              productPostId,
              checkCode: check.code,
            },
          },
          update: {
            status: check.passed ? ReadinessStatus.PASSED : ReadinessStatus.FAILED,
            message: check.message,
          },
          create: {
            productPostId,
            checkCode: check.code,
            status: check.passed ? ReadinessStatus.PASSED : ReadinessStatus.FAILED,
            message: check.message,
          },
        }),
      ),
    );

    await this.prisma.productPost.update({
      where: { id: productPostId },
      data: {
        readinessStatus: status,
        readinessErrorsJson: failedChecks.length ? failedChecks : undefined,
        status:
          status === ReadinessStatus.PASSED
            ? 'READY'
            : post.status === 'PUBLISHED'
              ? post.status
              : 'REVIEW_REQUIRED',
      },
    });

    return { status, checks };
  }
}
