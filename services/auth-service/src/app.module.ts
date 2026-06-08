import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { TerminusModule } from '@nestjs/terminus';
import { AuthModule } from './modules/auth/auth.module';
import { OtpModule } from './modules/otp/otp.module';
import { MfaModule } from './modules/mfa/mfa.module';
import { DatabaseModule } from './database/database.module';
import { RedisModule } from './redis/redis.module';
import { KafkaModule } from './kafka/kafka.module';
import { HealthController } from './health/health.controller';
import { validate } from './config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      validate,
    }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          name: 'global',
          ttl: 60000,
          limit: config.get<number>('RATE_LIMIT_GLOBAL', 100),
        },
        {
          name: 'auth',
          ttl: 60000,
          limit: config.get<number>('RATE_LIMIT_AUTH', 10),
        },
        {
          name: 'otp',
          ttl: 300000,
          limit: config.get<number>('RATE_LIMIT_OTP', 5),
        },
      ],
    }),
    TerminusModule,
    DatabaseModule,
    RedisModule,
    KafkaModule,
    AuthModule,
    OtpModule,
    MfaModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
