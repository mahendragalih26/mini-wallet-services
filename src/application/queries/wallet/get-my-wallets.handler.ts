import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { WalletRepository } from '../../ports/wallet.repository';
import { TOKENS } from '../../../shared/tokens';
import { GetMyWalletsQuery } from './get-my-wallets.query';

@QueryHandler(GetMyWalletsQuery)
export class GetMyWalletsHandler
  implements IQueryHandler<GetMyWalletsQuery>
{
  constructor(
    @Inject(TOKENS.WalletRepository)
    private readonly wallets: WalletRepository,
  ) {}

  async execute(query: GetMyWalletsQuery) {
    const wallets = await this.wallets.findByUserId(query.userId);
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
