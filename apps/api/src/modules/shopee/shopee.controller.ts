import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ShopeeSignatureService } from './shopee-signature.service';

@ApiTags('Shopee')
@Controller('shopee')
export class ShopeeController {
  constructor(private readonly signatureService: ShopeeSignatureService) {}

  @Get('oauth/authorize-url')
  getAuthorizeUrl(@Query('targetShopId') targetShopId: string) {
    return this.signatureService.createAuthorizeUrl(targetShopId);
  }

  @Get('oauth/callback')
  oauthCallback(@Query() query: Record<string, string>) {
    return {
      message: 'Persist Shopee auth code and exchange it for access token in the next implementation step.',
      query,
    };
  }

  @Post('imports/shop')
  createImportJob(@Body() body: Record<string, unknown>) {
    return {
      message: 'Shopee import job endpoint scaffolded. Worker implementation will fetch metadata and images.',
      body,
    };
  }
}
