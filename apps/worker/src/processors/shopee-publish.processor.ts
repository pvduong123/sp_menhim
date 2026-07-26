import { Processor, WorkerHost } from '@nestjs/bullmq';
import { queueNames } from '@workspace/config';
import { Job } from 'bullmq';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { createHmac } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { PrismaService } from '../prisma.service';
import { decryptToken } from '../token-crypto';

@Processor(queueNames.shopeePublish)
export class ShopeePublishProcessor extends WorkerHost {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    super();
  }

  async process(job: Job<{ publishJobId: string; productPostId: string }>) {
    await job.updateProgress(10);
    await this.prisma.publishJob.update({
      where: { id: job.data.publishJobId },
      data: { status: 'RUNNING', startedAt: new Date() },
    });

    const publishJob = await this.prisma.publishJob.findUniqueOrThrow({
      where: { id: job.data.publishJobId },
      include: {
        shopeeShop: { include: { authTokens: { orderBy: { createdAt: 'desc' }, take: 1 } } },
        items: true,
      },
    });
    const item = publishJob.items.find((entry) => entry.productPostId === job.data.productPostId);
    if (!item) throw new Error('Publish item not found');
    try {
      await this.prisma.publishJobItem.update({ where: { id: item.id }, data: { status: 'RUNNING' } });
      const post = await this.prisma.productPost.findUniqueOrThrow({
        where: { id: job.data.productPostId },
        include: { images: { orderBy: { sortOrder: 'asc' } }, variants: true, attributes: true },
      });
      const shop = publishJob.shopeeShop;
      const tokenRecord = shop?.authTokens[0];
      const encryptionKey = this.config.get<string>('SHOPEE_TOKEN_ENCRYPTION_KEY');
      if (!shop || !tokenRecord || !encryptionKey) throw new Error('Authorized Shopee token is unavailable');
      if (tokenRecord.expiresAt <= new Date()) throw new Error('Shopee access token has expired; reconnect the shop');
      const accessToken = decryptToken(tokenRecord.accessToken, encryptionKey);
      const imageIds: string[] = [];
      for (const image of post.images) {
        if (!image.finalStorageKey) throw new Error('Final product image is missing');
        imageIds.push(await this.uploadImage(image.finalStorageKey, accessToken, shop.shopeeShopId.toString()));
      }
      const payload = {
        original_price: Number(post.price),
        description: post.description,
        item_name: post.title,
        category_id: Number(post.categoryId),
        weight: 0.1,
        item_status: 'NORMAL',
        image: { image_id_list: imageIds },
        stock: post.variants.length ? undefined : post.stock,
        attribute_list: post.attributes.map((attribute) => ({
          attribute_id: Number(attribute.shopeeAttributeId),
          attribute_value_list: Array.isArray(attribute.valueJson)
            ? attribute.valueJson
            : [attribute.valueJson],
        })),
        model: post.variants.length
          ? post.variants.map((variant) => ({
              model_sku: variant.sku,
              original_price: Number(variant.price ?? post.price),
              stock_info: [{ seller_stock: [{ stock: variant.stock }] }],
              model_tier_index: [],
            }))
          : undefined,
      };
      const response = await this.callShopee(
        this.config.get('SHOPEE_ADD_ITEM_PATH') ?? '/api/v2/product/add_item',
        accessToken,
        shop.shopeeShopId.toString(),
        payload,
      );
      const shopeeItemId = String(response.item_id ?? (response.response as Record<string, unknown>)?.item_id ?? '');
      if (!shopeeItemId || response.error) throw new Error(JSON.stringify(response));
      const shopeeItemUrl = `https://shopee.vn/product/${shop.shopeeShopId}/${shopeeItemId}`;
      await this.prisma.$transaction([
        this.prisma.publishJobItem.update({
          where: { id: item.id },
          data: {
            status: 'SUCCEEDED',
            shopeeItemId,
            shopeeItemUrl,
            requestJson: payload,
            responseJson: response as Prisma.InputJsonValue,
          },
        }),
        this.prisma.productPost.update({ where: { id: post.id }, data: { status: 'PUBLISHED' } }),
        this.prisma.publishJob.update({
          where: { id: publishJob.id },
          data: { status: 'SUCCEEDED', successCount: 1, finishedAt: new Date() },
        }),
      ]);
      await job.updateProgress(100);
      return { shopeeItemId, shopeeItemUrl };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await this.prisma.$transaction([
        this.prisma.publishJobItem.update({
          where: { id: item.id },
          data: { status: 'FAILED', errorMessage: message },
        }),
        this.prisma.productPost.update({ where: { id: item.productPostId }, data: { status: 'FAILED' } }),
        this.prisma.publishJob.update({
          where: { id: publishJob.id },
          data: { status: 'FAILED', failedCount: 1, finishedAt: new Date(), errorMessage: message },
        }),
        this.prisma.publishLog.create({
          data: { publishJobId: publishJob.id, level: 'error', message },
        }),
      ]);
      throw error;
    }
  }

  private async uploadImage(storageKey: string, accessToken: string, shopId: string) {
    const root = this.config.get<string>('LOCAL_STORAGE_ROOT') ?? './storage';
    const buffer = await readFile(isAbsolute(storageKey) ? storageKey : join(root, storageKey));
    const form = new FormData();
    form.append('image', new Blob([buffer]), 'product.jpg');
    const response = await this.callShopee(
      this.config.get('SHOPEE_UPLOAD_IMAGE_PATH') ?? '/api/v2/media_space/upload_image',
      accessToken,
      shopId,
      form,
    );
    const imageId = String(
      (response.response as Record<string, unknown>)?.image_info
        ? ((response.response as Record<string, unknown>).image_info as Record<string, unknown>).image_id
        : response.image_id ?? '',
    );
    if (!imageId || response.error) throw new Error(`Shopee image upload failed: ${JSON.stringify(response)}`);
    return imageId;
  }

  private async callShopee(
    path: string,
    accessToken: string,
    shopId: string,
    body: Record<string, unknown> | FormData,
  ) {
    const partnerId = this.config.get<string>('SHOPEE_PARTNER_ID') ?? '';
    const partnerKey = this.config.get<string>('SHOPEE_PARTNER_KEY') ?? '';
    const baseUrl = this.config.get<string>('SHOPEE_BASE_URL') ?? 'https://partner.shopeemobile.com';
    const timestamp = Math.floor(Date.now() / 1000);
    const sign = createHmac('sha256', partnerKey)
      .update(`${partnerId}${path}${timestamp}${accessToken}${shopId}`)
      .digest('hex');
    const response = await fetch(
      `${baseUrl}${path}?partner_id=${partnerId}&timestamp=${timestamp}&access_token=${encodeURIComponent(accessToken)}&shop_id=${shopId}&sign=${sign}`,
      {
        method: 'POST',
        headers: body instanceof FormData ? undefined : { 'content-type': 'application/json' },
        body: body instanceof FormData ? body : JSON.stringify(body),
      },
    );
    const payload = (await response.json()) as Record<string, unknown>;
    if (!response.ok) throw new Error(`Shopee HTTP ${response.status}: ${JSON.stringify(payload)}`);
    return payload;
  }
}
