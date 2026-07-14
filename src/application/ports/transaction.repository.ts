export type TransactionType = 'DEPOSIT' | 'WITHDRAW' | 'TRANSFER';
export type TransactionStatus = 'PENDING' | 'COMPLETED' | 'FAILED';
export type LedgerEntryType = 'DEBIT' | 'CREDIT';

export interface TransactionRecord {
  id: string;
  type: TransactionType;
  status: TransactionStatus;
  amount: string;
  currency: string;
  fromWalletId: string | null;
  toWalletId: string | null;
  idempotencyKey: string;
  description: string | null;
  createdAt: Date;
}

export interface CreateTransferInput {
  fromWalletId: string;
  toWalletId: string;
  amount: string;
  currency: string;
  idempotencyKey: string;
  description?: string;
  fromBalanceAfter: string;
  toBalanceAfter: string;
  fromExpectedVersion: number;
  toExpectedVersion: number;
}

export interface CreateSingleWalletMovementInput {
  type: 'DEPOSIT' | 'WITHDRAW';
  walletId: string;
  amount: string;
  currency: string;
  idempotencyKey: string;
  description?: string;
  balanceAfter: string;
  expectedVersion: number;
  entryType: LedgerEntryType;
}

export interface TransactionRepository {
  findByIdempotencyKey(key: string): Promise<TransactionRecord | null>;
  findByUserId(userId: string, limit?: number): Promise<TransactionRecord[]>;
  createTransferAtomic(input: CreateTransferInput): Promise<TransactionRecord>;
  createSingleWalletMovementAtomic(
    input: CreateSingleWalletMovementInput,
  ): Promise<TransactionRecord>;
}
