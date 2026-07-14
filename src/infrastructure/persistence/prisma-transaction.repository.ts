import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  CreateSingleWalletMovementInput,
  CreateTransferInput,
  TransactionRecord,
  TransactionRepository,
} from '../../application/ports/transaction.repository';
import { OptimisticLockError } from '../../domain';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PrismaTransactionRepository implements TransactionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByIdempotencyKey(
    key: string,
  ): Promise<TransactionRecord | null> {
    const row = await this.prisma.transaction.findUnique({
      where: { idempotencyKey: key },
    });
    return row ? this.toRecord(row) : null;
  }

  async findByUserId(
    userId: string,
    limit = 50,
  ): Promise<TransactionRecord[]> {
    const wallets = await this.prisma.wallet.findMany({
      where: { userId },
      select: { id: true },
    });
    const walletIds = wallets.map((w) => w.id);
    if (walletIds.length === 0) {
      return [];
    }

    const rows = await this.prisma.transaction.findMany({
      where: {
        OR: [
          { fromWalletId: { in: walletIds } },
          { toWalletId: { in: walletIds } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map((row) => this.toRecord(row));
  }

  async createTransferAtomic(
    input: CreateTransferInput,
  ): Promise<TransactionRecord> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const fromUpdate = await tx.wallet.updateMany({
          where: {
            id: input.fromWalletId,
            version: input.fromExpectedVersion,
          },
          data: {
            balance: input.fromBalanceAfter,
            version: { increment: 1 },
          },
        });
        if (fromUpdate.count === 0) {
          throw new OptimisticLockError();
        }

        const toUpdate = await tx.wallet.updateMany({
          where: {
            id: input.toWalletId,
            version: input.toExpectedVersion,
          },
          data: {
            balance: input.toBalanceAfter,
            version: { increment: 1 },
          },
        });
        if (toUpdate.count === 0) {
          throw new OptimisticLockError();
        }

        const transaction = await tx.transaction.create({
          data: {
            type: 'TRANSFER',
            status: 'COMPLETED',
            amount: input.amount,
            currency: input.currency,
            fromWalletId: input.fromWalletId,
            toWalletId: input.toWalletId,
            idempotencyKey: input.idempotencyKey,
            description: input.description,
            ledgerEntries: {
              create: [
                {
                  walletId: input.fromWalletId,
                  amount: input.amount,
                  type: 'DEBIT',
                  balanceAfter: input.fromBalanceAfter,
                },
                {
                  walletId: input.toWalletId,
                  amount: input.amount,
                  type: 'CREDIT',
                  balanceAfter: input.toBalanceAfter,
                },
              ],
            },
          },
        });

        await tx.outboxEvent.create({
          data: {
            eventType: 'wallet.transferred',
            payload: {
              transactionId: transaction.id,
              fromWalletId: input.fromWalletId,
              toWalletId: input.toWalletId,
              amount: input.amount,
              currency: input.currency,
            },
          },
        });

        return this.toRecord(transaction);
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existing = await this.findByIdempotencyKey(input.idempotencyKey);
        if (existing) {
          return existing;
        }
      }
      throw error;
    }
  }

  async createSingleWalletMovementAtomic(
    input: CreateSingleWalletMovementInput,
  ): Promise<TransactionRecord> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const update = await tx.wallet.updateMany({
          where: {
            id: input.walletId,
            version: input.expectedVersion,
          },
          data: {
            balance: input.balanceAfter,
            version: { increment: 1 },
          },
        });
        if (update.count === 0) {
          throw new OptimisticLockError();
        }

        const transaction = await tx.transaction.create({
          data: {
            type: input.type,
            status: 'COMPLETED',
            amount: input.amount,
            currency: input.currency,
            fromWalletId: input.type === 'WITHDRAW' ? input.walletId : null,
            toWalletId: input.type === 'DEPOSIT' ? input.walletId : null,
            idempotencyKey: input.idempotencyKey,
            description: input.description,
            ledgerEntries: {
              create: [
                {
                  walletId: input.walletId,
                  amount: input.amount,
                  type: input.entryType,
                  balanceAfter: input.balanceAfter,
                },
              ],
            },
          },
        });

        await tx.outboxEvent.create({
          data: {
            eventType:
              input.type === 'DEPOSIT' ? 'wallet.deposited' : 'wallet.withdrawn',
            payload: {
              transactionId: transaction.id,
              walletId: input.walletId,
              amount: input.amount,
              currency: input.currency,
            },
          },
        });

        return this.toRecord(transaction);
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existing = await this.findByIdempotencyKey(input.idempotencyKey);
        if (existing) {
          return existing;
        }
      }
      throw error;
    }
  }

  private toRecord(row: {
    id: string;
    type: TransactionRecord['type'];
    status: TransactionRecord['status'];
    amount: { toString(): string };
    currency: string;
    fromWalletId: string | null;
    toWalletId: string | null;
    idempotencyKey: string;
    description: string | null;
    createdAt: Date;
  }): TransactionRecord {
    return {
      id: row.id,
      type: row.type,
      status: row.status,
      amount: row.amount.toString(),
      currency: row.currency,
      fromWalletId: row.fromWalletId,
      toWalletId: row.toWalletId,
      idempotencyKey: row.idempotencyKey,
      description: row.description,
      createdAt: row.createdAt,
    };
  }
}
