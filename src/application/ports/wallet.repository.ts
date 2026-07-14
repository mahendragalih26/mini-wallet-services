import { Wallet } from '../../domain';

export interface CreateWalletInput {
  userId: string;
  currency: string;
}

export interface WalletBalanceUpdate {
  walletId: string;
  expectedVersion: number;
  newBalance: string;
}

export interface WalletRepository {
  create(input: CreateWalletInput): Promise<Wallet>;
  findById(id: string): Promise<Wallet | null>;
  findByUserId(userId: string): Promise<Wallet[]>;
  findAll(): Promise<Wallet[]>;
  updateBalanceOptimistic(update: WalletBalanceUpdate): Promise<Wallet>;
}
