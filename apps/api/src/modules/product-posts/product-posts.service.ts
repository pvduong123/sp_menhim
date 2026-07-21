import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, NotFoundException } from '@nestjs/common';
import { ProductPostStatus } from '@prisma/client';
import { queueNames } from '@workspace/config';
import { Queue } from 'bullmq';
import { PaginationDto } from '../../common/pagination.dto';
import { PrismaService } from '../prisma.service';
import { CreateProductPostDto } from './product-posts.dto';
import { ReadinessService } from './readiness.service';

@Injectable()
export class ProductPostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly readinessService: ReadinessService,
    @InjectQueue(queueNames.shopeePublish) private readonly publishQueue: Queue,
  ) {}

  async list(query: PaginationDto) {
    const [items, total] = await Promise.all([
      this.prisma.productPost.findMany({
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { updatedAt: 'desc' },
        include: { targetShop: true, images: { orderBy: { sortOrder: 'asc' }, take: 1 } },
      }),
      this.prisma.productPost.count(),
    ]);

    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async detail(id: string) {
    const post = await this.prisma.productPost.findUnique({
      where: { id },
      include: {
        targetShop: true,
        images: { orderBy: { sortOrder: 'asc' } },
        readinessChecks: true,
        rawSnapshot: true,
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

  create(dto: CreateProductPostDto) {
    return this.prisma.productPost.create({
      data: {
        title: dto.title,
        normalizedTitle: dto.title.trim().toLowerCase(),
        description: dto.description,
        targetShopId: dto.targetShopId,
        price: dto.price,
        stock: dto.stock ?? 0,
        status: ProductPostStatus.DRAFT,
      },
    });
  }

  async queueSinglePublish(id: string) {
    const readiness = await this.readinessService.runForProduct(id);
    if (readiness.status !== 'PASSED') {
      return {
        queued: false,
        code: 'READINESS_CHECK_FAILED',
        message: 'Product post must pass readiness checks before publishing',
        readiness,
      };
    }

    const post = await this.detail(id);
    const job = await this.prisma.publishJob.create({
      data: {
        targetShopId: post.targetShopId!,
        totalCount: 1,
        items: { create: { productPostId: id } },
      },
      include: { items: true },
    });

    await this.publishQueue.add('publish-single-product-post', {
      publishJobId: job.id,
      productPostId: id,
    });

    return { queued: true, publishJobId: job.id };
  }
}
