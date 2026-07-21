import { Module } from '@nestjs/common';
import { TargetShopsController } from './target-shops.controller';
import { TargetShopsService } from './target-shops.service';

@Module({
  controllers: [TargetShopsController],
  providers: [TargetShopsService],
  exports: [TargetShopsService],
})
export class TargetShopsModule {}
