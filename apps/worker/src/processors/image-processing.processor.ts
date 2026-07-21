import { Processor, WorkerHost } from '@nestjs/bullmq';
import { queueNames } from '@workspace/config';
import { Job } from 'bullmq';

@Processor(queueNames.imageProcessing)
export class ImageProcessingProcessor extends WorkerHost {
  async process(job: Job<{ productImageId: string; imagePresetId?: string }>) {
    await job.updateProgress(100);
    return {
      message: 'Scaffold only: implement Sharp resize/frame/logo pipeline in Phase 3.',
      productImageId: job.data.productImageId,
    };
  }
}
