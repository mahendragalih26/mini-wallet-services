import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { CacheService } from '../../application/ports/cache.service';

@Injectable()
export class RedisCacheService implements CacheService, OnModuleDestroy {
  private readonly client: Redis;
  private readonly enabled: boolean;

  constructor(private readonly config: ConfigService) {
    this.enabled = this.config.get('REDIS_ENABLED') !== 'false';
    this.client = new Redis({
      host: this.config.get('REDIS_HOST', 'localhost'),
      port: Number(this.config.get('REDIS_PORT', 6379)),
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
    });
  }

  private async ensureConnected(): Promise<boolean> {
    if (!this.enabled) {
      return false;
    }
    try {
      if (this.client.status === 'wait') {
        await this.client.connect();
      }
      return true;
    } catch {
      return false;
    }
  }

  async get(key: string): Promise<string | null> {
    if (!(await this.ensureConnected())) {
      return null;
    }
    try {
      return await this.client.get(key);
    } catch {
      return null;
    }
  }

  async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    if (!(await this.ensureConnected())) {
      return;
    }
    try {
      await this.client.set(key, value, 'EX', ttlSeconds);
    } catch {
      // Cache must never break the write/read path.
    }
  }

  async del(...keys: string[]): Promise<void> {
    if (keys.length === 0 || !(await this.ensureConnected())) {
      return;
    }
    try {
      await this.client.del(...keys);
    } catch {
      // ignore
    }
  }

  async onModuleDestroy() {
    try {
      await this.client.quit();
    } catch {
      // ignore
    }
  }
}
