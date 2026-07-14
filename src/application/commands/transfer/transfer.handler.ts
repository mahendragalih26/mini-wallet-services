import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { Money, NotFoundError, ValidationError } from '../../../domain';
import { CacheService } from '../../ports/cache.service';
import { EventPublisher } from '../../ports/event.publisher';
import { TransactionRepository } from '../../ports/transaction.repository';
import { WalletRepository } from '../../ports/wallet.repository';
import { TOKENS } from '../../../shared/tokens';
import { TransferCommand } from './transfer.command';

@CommandHandler(TransferCommand)
export class TransferHandler implements ICommandHandler<TransferCommand> {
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

  async execute(command: TransferCommand) {
    if (command.fromWalletId === command.toWalletId) {
      throw new ValidationError('Cannot transfer to the same wallet');
    }

    const existing = await this.transactions.findByIdempotencyKey(
      command.idempotencyKey,
    );
    if (existing) {
      return existing;
    }

    const fromWallet = await this.wallets.findById(command.fromWalletId);
    if (!fromWallet) {
      throw new NotFoundError('Wallet', command.fromWalletId);
    }
    fromWallet.assertOwnedBy(command.userId);

    const toWallet = await this.wallets.findById(command.toWalletId);
    if (!toWallet) {
      throw new NotFoundError('Wallet', command.toWalletId);
    }

    if (fromWallet.currency !== toWallet.currency) {
      throw new ValidationError('Wallets must share the same currency');
    }

    const money = Money.create(command.amount, fromWallet.currency);
    const fromBalanceAfter = fromWallet.debit(money);
    const toBalanceAfter = toWallet.credit(money);

    const tx = await this.transactions.createTransferAtomic({
      fromWalletId: fromWallet.id,
      toWalletId: toWallet.id,
      amount: money.amount,
      currency: money.currency,
      idempotencyKey: command.idempotencyKey,
      description: command.description,
      fromBalanceAfter,
      toBalanceAfter,
      fromExpectedVersion: fromWallet.version,
      toExpectedVersion: toWallet.version,
    });

    await this.cache.del(
      `wallet:balance:${fromWallet.id}`,
      `wallet:balance:${toWallet.id}`,
    );

    await this.events.publish({
      eventType: 'wallet.transferred',
      payload: {
        transactionId: tx.id,
        fromWalletId: fromWallet.id,
        toWalletId: toWallet.id,
        fromUserId: fromWallet.userId,
        toUserId: toWallet.userId,
        amount: money.amount,
        currency: money.currency,
      },
    });

    return tx;
  }
}
