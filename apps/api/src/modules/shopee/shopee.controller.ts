import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser, Public, Roles } from '../../common/auth.decorators';
import { AuthUser } from '../../common/auth.types';
import { CreateShopeeImportDto } from './shopee.dto';
import { ShopeeService } from './shopee.service';

@ApiTags('Shopee')
@Controller('shopee')
export class ShopeeController {
  constructor(
    private readonly shopeeService: ShopeeService,
  ) {}

  @Get('oauth/authorize-url')
  getAuthorizeUrl(@Query('targetShopId') targetShopId: string, @CurrentUser() actor: AuthUser) {
    return this.shopeeService.createAuthorizeUrl(targetShopId, actor);
  }

  @Get('oauth/callback')
  @Public()
  oauthCallback(
    @Query('code') code: string,
    @Query('shop_id') shopId: string,
    @Query('state') state: string,
  ) {
    return this.shopeeService.completeOAuth(code, shopId, state);
  }

  @Post('imports/shop')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  createImportJob(@Body() dto: CreateShopeeImportDto, @CurrentUser() actor: AuthUser) {
    return this.shopeeService.createImport(dto, actor);
  }

  @Get('imports/:id')
  importDetail(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.shopeeService.importDetail(id, actor);
  }
}
