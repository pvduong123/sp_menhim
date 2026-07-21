import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PaginationDto } from '../../common/pagination.dto';
import { CreateTargetShopDto } from './target-shops.dto';
import { TargetShopsService } from './target-shops.service';

@ApiTags('Target shops')
@Controller('target-shops')
export class TargetShopsController {
  constructor(private readonly targetShopsService: TargetShopsService) {}

  @Get()
  list(@Query() query: PaginationDto) {
    return this.targetShopsService.list(query);
  }

  @Get(':id')
  detail(@Param('id') id: string) {
    return this.targetShopsService.detail(id);
  }

  @Post()
  create(@Body() dto: CreateTargetShopDto) {
    return this.targetShopsService.create(dto);
  }
}
