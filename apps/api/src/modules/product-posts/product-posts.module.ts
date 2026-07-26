import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { queueNames } from '@workspace/config';
import { ProductPostsController } from './product-posts.controller';
import { ProductPostsService } from './product-posts.service';
import { ReadinessService } from './readiness.service';
import { PublishPreviewService } from './publish-preview.service';

@Module({
  imports: [BullModule.registerQueue({ name: queueNames.shopeePublish })],
  controllers: [ProductPostsController],
  providers: [ProductPostsService, ReadinessService, PublishPreviewService],
  exports: [ProductPostsService, ReadinessService],
})
export class ProductPostsModule {}
