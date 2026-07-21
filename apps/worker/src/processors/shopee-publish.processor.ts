import { Processor, WorkerHost } from '@nestjs/bullmq';
import { queueNames } from '@workspace/config';
import { Job } from 'bullmq';
import { PrismaService } from '../prisma.service';

@Processor(queueNames.shopeePublish)
export class ShopeePublishProcessor extends WorkerHost {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async process(job: Job<{ publishJobId: string; productPostId: string }>) {
    await job.updateProgress(10);
    await this.prisma.publishJob.update({
      where: { id: job.data.publishJobId },
      data: { status: 'RUNNING', startedAt: new Date() },
    });

    await this.prisma.publishLog.create({
      data: {
        publishJobId: job.data.publishJobId,
        level: 'info',
        message: 'Shopee publish worker reached scaffold boundary.',
        metadataJson: {
          productPostId: job.data.productPostId,
          nextStep: 'Map product payload and call Shopee Open Platform item APIs.',
        },
      },
    });

    await job.updateProgress(100);
    await this.prisma.publishJob.update({
      where: { id: job.data.publishJobId },
      data: {
        status: 'FAILED',
        failedCount: 1,
        finishedAt: new Date(),
        errorMessage: 'Scaffold only: Shopee item publish API call is not implemented yet.',
      },
    });
  }
}
