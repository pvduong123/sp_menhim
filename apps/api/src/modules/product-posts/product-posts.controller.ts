import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PaginationDto } from '../../common/pagination.dto';
import { CreateProductPostDto } from './product-posts.dto';
import { ProductPostsService } from './product-posts.service';
import { ReadinessService } from './readiness.service';

@ApiTags('Product posts')
@Controller('product-posts')
export class ProductPostsController {
  constructor(
    private readonly productPostsService: ProductPostsService,
    private readonly readinessService: ReadinessService,
  ) {}

  @Get()
  list(@Query() query: PaginationDto) {
    return this.productPostsService.list(query);
  }

  @Get(':id')
  detail(@Param('id') id: string) {
    return this.productPostsService.detail(id);
  }

  @Post()
  create(@Body() dto: CreateProductPostDto) {
    return this.productPostsService.create(dto);
  }

  @Post(':id/run-readiness-check')
  runReadinessCheck(@Param('id') id: string) {
    return this.readinessService.runForProduct(id);
  }

  @Post(':id/publish')
  publish(@Param('id') id: string) {
    return this.productPostsService.queueSinglePublish(id);
  }
}
