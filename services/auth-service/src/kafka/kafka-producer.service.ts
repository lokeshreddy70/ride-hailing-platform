import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Kafka, logLevel } from 'kafkajs';

@Injectable()
export class KafkaProducerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaProducerService.name);
  private readonly kafka: Kafka;
  private producer: ReturnType<Kafka['producer']>;

  constructor(private readonly configService: ConfigService) {
    const brokers = this.configService.get<string>('KAFKA_BROKERS', 'localhost:9092').split(',').filter(Boolean);
    this.kafka = new Kafka({
      clientId: this.configService.get<string>('KAFKA_CLIENT_ID', 'PUSHAPKA-auth-service'),
      brokers,
      logLevel: logLevel.INFO,
    });
    this.producer = this.kafka.producer();
  }

  async onModuleInit(): Promise<void> {
    this.logger.log('Connecting Kafka producer');
    await this.producer.connect();
  }

  async emit(topic: string, message: unknown): Promise<void> {
    try {
      await this.producer.send({
        topic,
        messages: [{ key: `${Date.now()}`, value: JSON.stringify(message) }],
      });
    } catch (error) {
      this.logger.error(`Failed to emit event ${topic}`, error as any);
    }
  }

  async onModuleDestroy(): Promise<void> {
    this.logger.log('Disconnecting Kafka producer');
    await this.producer.disconnect();
  }
}

