import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { queueNames } from '@workspace/config';
import { PrismaModule } from './prisma.module';
import { ContentTransformProcessor } from './processors/content-transform.processor';
import { ImageProcessingProcessor } from './processors/image-processing.processor';
import { ReadinessCheckProcessor } from './processors/readiness-check.processor';
import { ShopeeImportProcessor } from './processors/shopee-import.processor';
import { ShopeePublishProcessor } from './processors/shopee-publish.processor';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get('REDIS_HOST') ?? 'localhost',
          port: Number(config.get('REDIS_PORT') ?? 6379),
        },
      }),
    }),
    BullModule.registerQueue(
      { name: queueNames.shopeeImport },
      { name: queueNames.imageProcessing },
      { name: queueNames.contentTransform },
      { name: queueNames.readinessCheck },
      { name: queueNames.shopeePublish },
      { name: queueNames.bulkProductUpdate },
    ),
    PrismaModule,
  ],
  providers: [
    ShopeeImportProcessor,
    ImageProcessingProcessor,
    ContentTransformProcessor,
    ReadinessCheckProcessor,
    ShopeePublishProcessor,
  ],
})
export class WorkerModule {}
