import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { queueNames } from '@workspace/config';
import { ShopeeController } from './shopee.controller';
import { ShopeeSignatureService } from './shopee-signature.service';
import { ShopeeService } from './shopee.service';

@Module({
  imports: [BullModule.registerQueue({ name: queueNames.shopeeImport }, { name: queueNames.shopeePublish })],
  controllers: [ShopeeController],
  providers: [ShopeeSignatureService, ShopeeService],
  exports: [ShopeeSignatureService, ShopeeService],
})
export class ShopeeModule {}
