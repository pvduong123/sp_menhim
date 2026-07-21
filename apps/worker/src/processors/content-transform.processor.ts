import { Processor, WorkerHost } from '@nestjs/bullmq';
import { queueNames } from '@workspace/config';
import { Job } from 'bullmq';

@Processor(queueNames.contentTransform)
export class ContentTransformProcessor extends WorkerHost {
  async process(job: Job<{ productPostId: string; targetShopId: string }>) {
    await job.updateProgress(100);
    return {
      message: 'Scaffold only: implement target shop replacement rules in Phase 4.',
      productPostId: job.data.productPostId,
    };
  }
}
