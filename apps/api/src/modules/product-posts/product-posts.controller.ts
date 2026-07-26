import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser, Roles } from '../../common/auth.decorators';
import { AuthUser } from '../../common/auth.types';
import { PaginationDto } from '../../common/pagination.dto';
import { CreateProductPostDto, ReviewProductPostDto, UpdateProductPostDto } from './product-posts.dto';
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
  list(@Query() query: PaginationDto, @CurrentUser() actor: AuthUser) {
    return this.productPostsService.list(query, actor);
  }

  @Get(':id')
  detail(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.productPostsService.detail(id, actor);
  }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  create(@Body() dto: CreateProductPostDto, @CurrentUser() actor: AuthUser) {
    return this.productPostsService.create(dto, actor);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateProductPostDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.productPostsService.update(id, dto, actor);
  }

  @Post(':id/copy')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  copy(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.productPostsService.copy(id, actor);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  archive(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.productPostsService.archive(id, actor);
  }

  @Post(':id/review')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  review(
    @Param('id') id: string,
    @Body() dto: ReviewProductPostDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.productPostsService.review(id, dto, actor);
  }

  @Post(':id/run-readiness-check')
  runReadinessCheck(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.productPostsService.runReadiness(id, actor);
  }

  @Post(':id/publish')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  publish(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.productPostsService.queueSinglePublish(id, actor);
  }
}
