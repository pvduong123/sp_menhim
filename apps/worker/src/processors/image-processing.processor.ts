import { Processor, WorkerHost } from '@nestjs/bullmq';
import { queueNames } from '@workspace/config';
import { Job } from 'bullmq';
import { ConfigService } from '@nestjs/config';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import sharp from 'sharp';
import { PrismaService } from '../prisma.service';

@Processor(queueNames.imageProcessing)
export class ImageProcessingProcessor extends WorkerHost {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    super();
  }

  async process(job: Job<{ productImageId: string; imagePresetId?: string }>) {
    const image = await this.prisma.productImage.findUniqueOrThrow({ where: { id: job.data.productImageId } });
    const preset = job.data.imagePresetId
      ? await this.prisma.imagePreset.findUnique({ where: { id: job.data.imagePresetId } })
      : null;
    await this.prisma.productImage.update({ where: { id: image.id }, data: { status: 'PROCESSING' } });
    try {
      const root = this.config.get<string>('LOCAL_STORAGE_ROOT') ?? './storage';
      const input = image.originalStorageKey
        ? await readFile(isAbsolute(image.originalStorageKey) ? image.originalStorageKey : join(root, image.originalStorageKey))
        : await this.download(image.originalUrl);
      const config = (preset?.configJson ?? {}) as Record<string, unknown>;
      const width = Number(config.width ?? 1000);
      const height = Number(config.height ?? 1000);
      const output = await sharp(input)
        .rotate()
        .resize(width, height, { fit: 'contain', background: '#ffffff' })
        .jpeg({ quality: Number(config.quality ?? 90) })
        .toBuffer();
      const key = `final/${randomUUID()}.jpg`;
      await mkdir(join(root, 'final'), { recursive: true });
      await writeFile(join(root, key), output);
      const metadata = await sharp(output).metadata();
      await this.prisma.productImage.update({
        where: { id: image.id },
        data: {
          finalStorageKey: key,
          processedStorageKey: key,
          imageHash: createHash('sha256').update(output).digest('hex'),
          width: metadata.width,
          height: metadata.height,
          status: 'PROCESSED',
          processingError: null,
        },
      });
      const unfinished = await this.prisma.productImage.count({
        where: { productPostId: image.productPostId, status: { in: ['UPLOADED', 'IMPORTED', 'PROCESSING'] } },
      });
      if (unfinished === 0) {
        const failed = await this.prisma.productImage.count({
          where: { productPostId: image.productPostId, status: 'FAILED' },
        });
        await this.prisma.productPost.update({
          where: { id: image.productPostId },
          data: { imageTransformStatus: failed ? 'FAILED' : 'SUCCEEDED', status: 'REVIEW_REQUIRED' },
        });
      }
      await job.updateProgress(100);
      return { productImageId: image.id, finalStorageKey: key };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await this.prisma.productImage.update({
        where: { id: image.id },
        data: { status: 'FAILED', processingError: message },
      });
      throw error;
    }
  }

  private async download(url: string | null) {
    if (!url) throw new Error('Product image has no source');
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Image download failed with HTTP ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  }
}
