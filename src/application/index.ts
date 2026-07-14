import { RegisterHandler } from './commands/auth/register.handler';
import { LoginHandler } from './commands/auth/login.handler';
import { RefreshTokenHandler } from './commands/auth/refresh-token.handler';
import { CreateWalletHandler } from './commands/wallet/create-wallet.handler';
import { DepositHandler } from './commands/wallet/deposit.handler';
import { WithdrawHandler } from './commands/wallet/withdraw.handler';
import { TransferHandler } from './commands/transfer/transfer.handler';
import { GetMyWalletsHandler } from './queries/wallet/get-my-wallets.handler';
import { GetWalletBalanceHandler } from './queries/wallet/get-wallet-balance.handler';
import { GetMyTransactionsHandler } from './queries/transaction/get-my-transactions.handler';
import { ListAllWalletsHandler } from './queries/admin/list-all-wallets.handler';

export const CommandHandlers = [
  RegisterHandler,
  LoginHandler,
  RefreshTokenHandler,
  CreateWalletHandler,
  DepositHandler,
  WithdrawHandler,
  TransferHandler,
];

export const QueryHandlers = [
  GetMyWalletsHandler,
  GetWalletBalanceHandler,
  GetMyTransactionsHandler,
  ListAllWalletsHandler,
];

export * from './commands/auth/register.command';
export * from './commands/auth/login.command';
export * from './commands/auth/refresh-token.command';
export * from './commands/wallet/create-wallet.command';
export * from './commands/wallet/deposit.command';
export * from './commands/wallet/withdraw.command';
export * from './commands/transfer/transfer.command';
export * from './queries/wallet/get-my-wallets.query';
export * from './queries/wallet/get-wallet-balance.query';
export * from './queries/transaction/get-my-transactions.query';
export * from './queries/admin/list-all-wallets.query';
export * from './ports';
