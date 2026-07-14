import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqplib';

/**
 * In-process notification consumer.
 * Same pattern you later extract into a dedicated notification-service.
 */
@Injectable()
export class NotificationConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationConsumer.name);
  private connection: amqp.ChannelModel | null = null;
  private channel: amqp.Channel | null = null;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit() {
    if (this.config.get('RABBITMQ_ENABLED') === 'false') {
      return;
    }

    try {
      const url = this.config.get(
        'RABBITMQ_URL',
        'amqp://wallet:wallet@localhost:5672',
      );
      const queue = this.config.get(
        'RABBITMQ_NOTIFICATION_QUEUE',
        'wallet.notifications',
      );
      const exchange = this.config.get(
        'RABBITMQ_EXCHANGE',
        'wallet.events',
      );

      this.connection = await amqp.connect(url);
      this.channel = await this.connection.createChannel();
      await this.channel.assertExchange(exchange, 'topic', { durable: true });
      await this.channel.assertQueue(queue, { durable: true });
      await this.channel.bindQueue(queue, exchange, 'wallet.#');
      await this.channel.consume(queue, (msg) => {
        if (!msg) {
          return;
        }
        try {
          const event = JSON.parse(msg.content.toString()) as {
            eventType: string;
            payload: Record<string, unknown>;
          };
          this.logger.log(
            `[notification] ${event.eventType} -> ${JSON.stringify(event.payload)}`,
          );
          this.channel?.ack(msg);
        } catch (error) {
          this.logger.error(`Failed to process message: ${String(error)}`);
          this.channel?.nack(msg, false, false);
        }
      });
      this.logger.log(`Notification consumer listening on queue=${queue}`);
    } catch (error) {
      this.logger.warn(
        `Notification consumer not started: ${String(error)}`,
      );
    }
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
