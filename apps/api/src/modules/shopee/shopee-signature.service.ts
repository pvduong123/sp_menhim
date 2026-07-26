import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'node:crypto';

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
    const state = encodeURIComponent(this.createState(targetShopId));

    return {
      url: `${baseUrl}${path}?partner_id=${partnerId}&timestamp=${timestamp}&sign=${sign}&redirect=${encodeURIComponent(
        redirect,
      )}&state=${state}`,
    };
  }

  createState(targetShopId: string) {
    const payload = Buffer.from(JSON.stringify({ targetShopId, createdAt: Date.now() })).toString('base64url');
    const signature = createHmac(
      'sha256',
      this.configService.get<string>('JWT_ACCESS_SECRET') ?? 'local-access-secret-change-me',
    )
      .update(payload)
      .digest('base64url');
    return `${payload}.${signature}`;
  }

  verifyState(state: string) {
    const [payload, signature] = decodeURIComponent(state).split('.');
    if (!payload || !signature) throw new Error('Invalid state');
    const expected = createHmac(
      'sha256',
      this.configService.get<string>('JWT_ACCESS_SECRET') ?? 'local-access-secret-change-me',
    )
      .update(payload)
      .digest('base64url');
    if (
      signature.length !== expected.length ||
      !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
    ) {
      throw new Error('Invalid state signature');
    }
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString()) as {
      targetShopId: string;
      createdAt: number;
    };
    if (Date.now() - parsed.createdAt > 10 * 60 * 1000) throw new Error('State expired');
    return parsed.targetShopId;
  }
}
