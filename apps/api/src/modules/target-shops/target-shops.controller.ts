import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser, Roles } from '../../common/auth.decorators';
import { AuthUser } from '../../common/auth.types';
import { PaginationDto } from '../../common/pagination.dto';
import { CreateTargetShopDto, UpdateTargetShopDto } from './target-shops.dto';
import { TargetShopsService } from './target-shops.service';

@ApiTags('Target shops')
@Controller('target-shops')
export class TargetShopsController {
  constructor(private readonly targetShopsService: TargetShopsService) {}

  @Get()
  list(@Query() query: PaginationDto, @CurrentUser() actor: AuthUser) {
    return this.targetShopsService.list(query, actor);
  }

  @Get(':id')
  detail(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.targetShopsService.detail(id, actor);
  }

  @Post()
  @Roles(UserRole.ADMIN)
  create(@Body() dto: CreateTargetShopDto, @CurrentUser() actor: AuthUser) {
    return this.targetShopsService.create(dto, actor);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  update(@Param('id') id: string, @Body() dto: UpdateTargetShopDto, @CurrentUser() actor: AuthUser) {
    return this.targetShopsService.update(id, dto, actor);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  deactivate(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.targetShopsService.deactivate(id, actor);
  }
}
