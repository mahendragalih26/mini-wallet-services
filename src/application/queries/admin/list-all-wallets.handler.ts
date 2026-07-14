import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { WalletRepository } from '../../ports/wallet.repository';
import { TOKENS } from '../../../shared/tokens';
import { ListAllWalletsQuery } from './list-all-wallets.query';

@QueryHandler(ListAllWalletsQuery)
export class ListAllWalletsHandler
  implements IQueryHandler<ListAllWalletsQuery>
{
  constructor(
    @Inject(TOKENS.WalletRepository)
    private readonly wallets: WalletRepository,
  ) {}

  async execute() {
    const wallets = await this.wallets.findAll();
    return wallets.map((w) => ({
      id: w.id,
      userId: w.userId,
      currency: w.currency,
      balance: w.balance,
      isFrozen: w.isFrozen,
      version: w.version,
    }));
  }
}
