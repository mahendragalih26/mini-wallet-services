import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqplib';
import {
  DomainEvent,
  EventPublisher,
} from '../../application/ports/event.publisher';

@Injectable()
export class RabbitMqEventPublisher
  implements EventPublisher, OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(RabbitMqEventPublisher.name);
  private connection: amqp.ChannelModel | null = null;
  private channel: amqp.Channel | null = null;
  private exchange: string;
  private enabled = true;

  constructor(private readonly config: ConfigService) {
    this.exchange = this.config.get(
      'RABBITMQ_EXCHANGE',
      'wallet.events',
    );
  }

  async onModuleInit() {
    if (this.config.get('RABBITMQ_ENABLED') === 'false') {
      this.enabled = false;
      this.logger.warn('RabbitMQ disabled via RABBITMQ_ENABLED=false');
      return;
    }

    try {
      const url = this.config.get(
        'RABBITMQ_URL',
        'amqp://wallet:wallet@localhost:5672',
      );
      this.connection = await amqp.connect(url);
      this.channel = await this.connection.createChannel();
      await this.channel.assertExchange(this.exchange, 'topic', {
        durable: true,
      });

      const queue = this.config.get(
        'RABBITMQ_NOTIFICATION_QUEUE',
        'wallet.notifications',
      );
      await this.channel.assertQueue(queue, { durable: true });
      await this.channel.bindQueue(queue, this.exchange, 'wallet.#');
      this.logger.log(`Connected to RabbitMQ exchange=${this.exchange}`);
    } catch (error) {
      this.enabled = false;
      this.logger.warn(
        `RabbitMQ unavailable; events will be logged only: ${String(error)}`,
      );
    }
  }

  async publish(event: DomainEvent): Promise<void> {
    const body = Buffer.from(JSON.stringify(event));
    if (!this.enabled || !this.channel) {
      this.logger.log(
        `[event-fallback] ${event.eventType} ${body.toString()}`,
      );
      return;
    }

    this.channel.publish(this.exchange, event.eventType, body, {
      contentType: 'application/json',
      persistent: true,
    });
  }

  async onModuleDestroy() {
    try {
      await this.channel?.close();
      await this.connection?.close();
    } catch {
      // ignore
    }
  }
}
