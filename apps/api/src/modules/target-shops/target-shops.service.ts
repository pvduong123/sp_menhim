import { Injectable, NotFoundException } from '@nestjs/common';
import { PaginationDto } from '../../common/pagination.dto';
import { PrismaService } from '../prisma.service';
import { CreateTargetShopDto } from './target-shops.dto';

@Injectable()
export class TargetShopsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PaginationDto) {
    const [items, total] = await Promise.all([
      this.prisma.targetShop.findMany({
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.targetShop.count(),
    ]);

    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async detail(id: string) {
    const shop = await this.prisma.targetShop.findUnique({
      where: { id },
      include: { shopeeShops: true, imagePresets: true, replacementRules: true },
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

  create(dto: CreateTargetShopDto) {
    return this.prisma.targetShop.create({ data: dto });
  }
}
