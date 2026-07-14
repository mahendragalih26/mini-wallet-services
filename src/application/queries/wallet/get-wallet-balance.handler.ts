import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotFoundError } from '../../../domain';
import { CacheService } from '../../ports/cache.service';
import { WalletRepository } from '../../ports/wallet.repository';
import { TOKENS } from '../../../shared/tokens';
import { GetWalletBalanceQuery } from './get-wallet-balance.query';

@QueryHandler(GetWalletBalanceQuery)
export class GetWalletBalanceHandler
  implements IQueryHandler<GetWalletBalanceQuery>
{
  constructor(
    @Inject(TOKENS.WalletRepository)
    private readonly wallets: WalletRepository,
    @Inject(TOKENS.CacheService)
    private readonly cache: CacheService,
    private readonly config: ConfigService,
  ) {}

  async execute(query: GetWalletBalanceQuery) {
    const cacheKey = `wallet:balance:${query.walletId}`;
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached) as {
        walletId: string;
        userId: string;
        currency: string;
        balance: string;
        cached: boolean;
      };
      if (!query.isAdmin && parsed.userId !== query.userId) {
        throw new NotFoundError('Wallet', query.walletId);
      }
      return { ...parsed, cached: true };
    }

    const wallet = await this.wallets.findById(query.walletId);
    if (!wallet) {
      throw new NotFoundError('Wallet', query.walletId);
    }
    if (!query.isAdmin) {
      wallet.assertOwnedBy(query.userId);
    }

    const result = {
      walletId: wallet.id,
      userId: wallet.userId,
      currency: wallet.currency,
      balance: wallet.balance,
      cached: false,
    };

    const ttl = Number(
      this.config.get('REDIS_BALANCE_TTL_SECONDS') ?? 30,
    );
    await this.cache.set(cacheKey, JSON.stringify(result), ttl);
    return result;
  }
}
