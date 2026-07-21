import { Processor, WorkerHost } from '@nestjs/bullmq';
import { queueNames } from '@workspace/config';
import { Job } from 'bullmq';

@Processor(queueNames.readinessCheck)
export class ReadinessCheckProcessor extends WorkerHost {
  async process(job: Job<{ productPostId: string }>) {
    await job.updateProgress(100);
    return {
      message: 'Scaffold only: API currently performs synchronous readiness checks.',
      productPostId: job.data.productPostId,
    };
  }
}
