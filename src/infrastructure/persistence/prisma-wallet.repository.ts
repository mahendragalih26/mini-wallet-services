import { Injectable } from '@nestjs/common';
import { Wallet } from '../../domain';
import {
  CreateWalletInput,
  WalletBalanceUpdate,
  WalletRepository,
} from '../../application/ports/wallet.repository';
import { OptimisticLockError } from '../../domain';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PrismaWalletRepository implements WalletRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateWalletInput): Promise<Wallet> {
    const row = await this.prisma.wallet.create({
      data: {
        userId: input.userId,
        currency: input.currency,
      },
    });
    return this.toDomain(row);
  }

  async findById(id: string): Promise<Wallet | null> {
    const row = await this.prisma.wallet.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async findByUserId(userId: string): Promise<Wallet[]> {
    const rows = await this.prisma.wallet.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((row) => this.toDomain(row));
  }

  async findAll(): Promise<Wallet[]> {
    const rows = await this.prisma.wallet.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((row) => this.toDomain(row));
  }

  async updateBalanceOptimistic(
    update: WalletBalanceUpdate,
  ): Promise<Wallet> {
    const result = await this.prisma.wallet.updateMany({
      where: { id: update.walletId, version: update.expectedVersion },
      data: {
        balance: update.newBalance,
        version: { increment: 1 },
      },
    });

    if (result.count === 0) {
      throw new OptimisticLockError();
    }

    const row = await this.prisma.wallet.findUniqueOrThrow({
      where: { id: update.walletId },
    });
    return this.toDomain(row);
  }

  private toDomain(row: {
    id: string;
    userId: string;
    currency: string;
    balance: { toString(): string };
    version: number;
    isFrozen: boolean;
  }): Wallet {
    return Wallet.create({
      id: row.id,
      userId: row.userId,
      currency: row.currency,
      balance: row.balance.toString(),
      version: row.version,
      isFrozen: row.isFrozen,
    });
  }
}
