import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { Money, NotFoundError } from '../../../domain';
import { CacheService } from '../../ports/cache.service';
import { EventPublisher } from '../../ports/event.publisher';
import { TransactionRepository } from '../../ports/transaction.repository';
import { WalletRepository } from '../../ports/wallet.repository';
import { TOKENS } from '../../../shared/tokens';
import { DepositCommand } from './deposit.command';

@CommandHandler(DepositCommand)
export class DepositHandler implements ICommandHandler<DepositCommand> {
  constructor(
    @Inject(TOKENS.WalletRepository)
    private readonly wallets: WalletRepository,
    @Inject(TOKENS.TransactionRepository)
    private readonly transactions: TransactionRepository,
    @Inject(TOKENS.CacheService)
    private readonly cache: CacheService,
    @Inject(TOKENS.EventPublisher)
    private readonly events: EventPublisher,
  ) {}

  async execute(command: DepositCommand) {
    const existing = await this.transactions.findByIdempotencyKey(
      command.idempotencyKey,
    );
    if (existing) {
      return existing;
    }

    const wallet = await this.wallets.findById(command.walletId);
    if (!wallet) {
      throw new NotFoundError('Wallet', command.walletId);
    }
    wallet.assertOwnedBy(command.userId);

    const money = Money.create(command.amount, wallet.currency);
    const balanceAfter = wallet.credit(money);

    const tx = await this.transactions.createSingleWalletMovementAtomic({
      type: 'DEPOSIT',
      walletId: wallet.id,
      amount: money.amount,
      currency: money.currency,
      idempotencyKey: command.idempotencyKey,
      description: command.description,
      balanceAfter,
      expectedVersion: wallet.version,
      entryType: 'CREDIT',
    });

    await this.cache.del(`wallet:balance:${wallet.id}`);
    await this.events.publish({
      eventType: 'wallet.deposited',
      payload: {
        transactionId: tx.id,
        walletId: wallet.id,
        userId: command.userId,
        amount: money.amount,
        currency: money.currency,
      },
    });

    return tx;
  }
}
