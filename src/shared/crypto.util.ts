import { createHash } from 'crypto';

export function createIdempotencyKey(prefix?: string): string {
  const random = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return prefix ? `${prefix}:${random}` : random;
}

export function sha256(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}
