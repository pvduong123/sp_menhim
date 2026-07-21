import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'node:crypto';

@Injectable()
export class ShopeeSignatureService {
  constructor(private readonly configService: ConfigService) {}

  sign(path: string, timestamp: number, accessToken = '', shopId = '') {
    const partnerId = this.configService.get('SHOPEE_PARTNER_ID') ?? '';
    const partnerKey = this.configService.get('SHOPEE_PARTNER_KEY') ?? '';
    const baseString = `${partnerId}${path}${timestamp}${accessToken}${shopId}`;

    return createHmac('sha256', partnerKey).update(baseString).digest('hex');
  }

  createAuthorizeUrl(targetShopId: string) {
    const partnerId = this.configService.get('SHOPEE_PARTNER_ID') ?? '';
    const redirect = this.configService.get('SHOPEE_REDIRECT_URL') ?? '';
    const baseUrl = this.configService.get('SHOPEE_BASE_URL') ?? 'https://partner.shopeemobile.com';
    const path = '/api/v2/shop/auth_partner';
    const timestamp = Math.floor(Date.now() / 1000);
    const sign = this.sign(path, timestamp);
    const state = encodeURIComponent(JSON.stringify({ targetShopId }));

    return {
      url: `${baseUrl}${path}?partner_id=${partnerId}&timestamp=${timestamp}&sign=${sign}&redirect=${encodeURIComponent(
        redirect,
      )}&state=${state}`,
    };
  }
}
