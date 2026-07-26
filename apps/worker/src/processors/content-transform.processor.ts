import { Processor, WorkerHost } from '@nestjs/bullmq';
import { queueNames } from '@workspace/config';
import { Job } from 'bullmq';
import { PrismaService } from '../prisma.service';

@Processor(queueNames.contentTransform)
export class ContentTransformProcessor extends WorkerHost {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async process(job: Job<{ productPostId: string; targetShopId: string }>) {
    const post = await this.prisma.productPost.findUniqueOrThrow({ where: { id: job.data.productPostId } });
    const shop = await this.prisma.targetShop.findUniqueOrThrow({
      where: { id: job.data.targetShopId },
      include: { replacementRules: { where: { status: 'ACTIVE' } } },
    });
    await this.prisma.productPost.update({
      where: { id: post.id },
      data: { contentTransformStatus: 'PROCESSING', status: 'PROCESSING' },
    });

    let title = post.title;
    let description = post.description ?? '';
    for (const rule of shop.replacementRules) {
      const flags = rule.isCaseSensitive ? 'g' : 'gi';
      const escaped = rule.matchText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern =
        rule.matchType === 'REGEX'
          ? new RegExp(rule.matchText, flags)
          : rule.matchType === 'EXACT'
            ? new RegExp(`^${escaped}$`, flags)
            : new RegExp(escaped, flags);
      if (rule.fieldScope === 'TITLE' || rule.fieldScope === 'ALL') title = title.replace(pattern, rule.replacementText);
      if (rule.fieldScope === 'DESCRIPTION' || rule.fieldScope === 'ALL') {
        description = description.replace(pattern, rule.replacementText);
      }
    }

    await this.prisma.productPost.update({
      where: { id: post.id },
      data: {
        title,
        normalizedTitle: title.trim().toLowerCase(),
        description,
        contentTransformStatus: 'SUCCEEDED',
        status: 'REVIEW_REQUIRED',
      },
    });
    await job.updateProgress(100);
    return { productPostId: post.id, transformed: true };
  }
}
