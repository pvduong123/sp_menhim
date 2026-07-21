import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma.module';
import { ProductPostsModule } from './product-posts/product-posts.module';
import { ShopeeModule } from './shopee/shopee.module';
import { StorageModule } from './storage/storage.module';
import { TargetShopsModule } from './target-shops/target-shops.module';
import { UsersModule } from './users/users.module';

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
    PrismaModule,
    AuthModule,
    UsersModule,
    TargetShopsModule,
    ProductPostsModule,
    StorageModule,
    ShopeeModule,
  ],
})
export class AppModule {}
