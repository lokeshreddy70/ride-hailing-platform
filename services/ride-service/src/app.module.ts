import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { TerminusModule } from '@nestjs/terminus';
import { DatabaseModule } from './database/database.module';
import { RedisModule } from './redis/redis.module';
import { KafkaModule } from './kafka/kafka.module';
import { BookingModule } from './modules/booking/booking.module';
import { PricingModule } from './modules/pricing/pricing.module';
import { SelfDriveModule } from './modules/self-drive/self-drive.module';
import { HealthController } from './health/health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    ThrottlerModule.forRoot({
      ttl: 60,
      limit: 100,
    }),
    TerminusModule,
    DatabaseModule,
    RedisModule,
    KafkaModule,
    PricingModule,
    BookingModule,
    SelfDriveModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
