import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { queueNames } from '@workspace/config';
import { Job, Queue } from 'bullmq';
import { ImportOrigin, JobItemStatus, JobStatus, Prisma, ProductPostStatus, SourcePlatform } from '@prisma/client';
import { PrismaService } from '../prisma.service';

@Processor(queueNames.shopeeImport)
export class ShopeeImportProcessor extends WorkerHost {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(queueNames.imageProcessing) private readonly imageQueue: Queue,
    @InjectQueue(queueNames.contentTransform) private readonly contentQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<{ importJobId: string }>) {
    await job.updateProgress(10);
    await this.prisma.importJob.update({
      where: { id: job.data.importJobId },
      data: { status: 'RUNNING', startedAt: new Date() },
    });

    const importJob = await this.prisma.importJob.findUniqueOrThrow({
      where: { id: job.data.importJobId },
      include: { items: true },
    });
    const options = (importJob.optionsJson ?? {}) as Record<string, unknown>;
    const providedItems = Array.isArray(options.providedItems)
      ? (options.providedItems as Array<Record<string, unknown>>)
      : [];

    if (!providedItems.length) {
      await this.prisma.importJob.update({
        where: { id: importJob.id },
        data: {
          status: JobStatus.FAILED,
          failedCount: 1,
          finishedAt: new Date(),
          errorMessage:
            'No import items were supplied. Fetching arbitrary public Shopee shops requires an approved source adapter.',
        },
      });
      throw new Error('SHOPEE_SOURCE_ADAPTER_REQUIRED');
    }

    let successCount = 0;
    let failedCount = 0;
    for (let index = 0; index < providedItems.length; index += 1) {
      const item = providedItems[index];
      const sourceProductId = String(item.sourceProductId ?? '');
      const jobItem = importJob.items.find((entry) => entry.sourceProductId === sourceProductId);
      try {
        const snapshot = await this.prisma.rawSnapshot.create({
          data: {
            sourcePlatform: SourcePlatform.SHOPEE,
            sourceUrl: jobItem?.sourceUrl ?? importJob.sourceUrl,
            sourceShopId: importJob.sourceShopId,
            sourceProductId,
            payloadJson: (item.raw ?? item) as Prisma.InputJsonValue,
            fetchedAt: new Date(),
          },
        });
        const imageUrls = Array.isArray(item.imageUrls) ? item.imageUrls.map(String) : [];
        const post = await this.prisma.productPost.create({
          data: {
            title: String(item.title),
            normalizedTitle: String(item.title).trim().toLowerCase(),
            description: item.description ? String(item.description) : undefined,
            sourcePlatform: SourcePlatform.SHOPEE,
            sourceShopId: importJob.sourceShopId,
            sourceProductId,
            sourceUrl: jobItem?.sourceUrl ?? importJob.sourceUrl,
            targetShopId: importJob.targetShopId,
            categoryId: item.categoryId ? String(item.categoryId) : undefined,
            price: typeof item.price === 'number' ? item.price : undefined,
            stock: typeof item.stock === 'number' ? item.stock : 0,
            status: ProductPostStatus.REVIEW_REQUIRED,
            importOrigin: ImportOrigin.SHOPEE_PUBLIC_REFERENCE,
            requiresTargetShopTransform: true,
            rawSnapshotId: snapshot.id,
            createdById: importJob.createdById,
            updatedById: importJob.createdById,
            images: {
              create: imageUrls.map((originalUrl, sortOrder) => ({
                originalUrl,
                sortOrder,
                status: 'IMPORTED',
              })),
            },
          },
        });
        await this.prisma.postSnapshot.create({
          data: { productPostId: post.id, rawSnapshotId: snapshot.id, snapshotType: 'IMPORT' },
        });
        const createdImages = await this.prisma.productImage.findMany({
          where: { productPostId: post.id },
          select: { id: true },
        });
        await Promise.all([
          this.contentQueue.add('transform-imported-content', {
            productPostId: post.id,
            targetShopId: importJob.targetShopId,
          }),
          ...createdImages.map((image) =>
            this.imageQueue.add('process-imported-image', {
              productImageId: image.id,
              imagePresetId: importJob.imagePresetId ?? undefined,
            }),
          ),
        ]);
        if (jobItem) {
          await this.prisma.jobItem.update({
            where: { id: jobItem.id },
            data: { status: JobItemStatus.SUCCEEDED, resultProductPostId: post.id },
          });
        }
        successCount += 1;
      } catch (error) {
        failedCount += 1;
        if (jobItem) {
          await this.prisma.jobItem.update({
            where: { id: jobItem.id },
            data: { status: JobItemStatus.FAILED, errorMessage: error instanceof Error ? error.message : String(error) },
          });
        }
      }
      await job.updateProgress(Math.round(((index + 1) / providedItems.length) * 100));
    }

    await this.prisma.importJob.update({
      where: { id: importJob.id },
      data: {
        status: failedCount === 0 ? JobStatus.SUCCEEDED : successCount ? JobStatus.PARTIALLY_SUCCEEDED : JobStatus.FAILED,
        successCount,
        failedCount,
        finishedAt: new Date(),
      },
    });
  }
}
