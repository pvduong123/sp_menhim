import { Processor, WorkerHost } from '@nestjs/bullmq';
import { queueNames } from '@workspace/config';
import { Job } from 'bullmq';
import { PrismaService } from '../prisma.service';

@Processor(queueNames.shopeeImport)
export class ShopeeImportProcessor extends WorkerHost {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async process(job: Job<{ importJobId: string }>) {
    await job.updateProgress(10);
    await this.prisma.importJob.update({
      where: { id: job.data.importJobId },
      data: { status: 'RUNNING', startedAt: new Date() },
    });

    await job.updateProgress(100);
    await this.prisma.importJob.update({
      where: { id: job.data.importJobId },
      data: {
        status: 'SUCCEEDED',
        finishedAt: new Date(),
        errorMessage: 'Scaffold only: implement Shopee metadata + image import in Phase 4.',
      },
    });
  }
}
