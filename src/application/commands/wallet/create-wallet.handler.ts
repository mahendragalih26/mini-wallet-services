import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { ConflictError, Money } from '../../../domain';
import { WalletRepository } from '../../ports/wallet.repository';
import { TOKENS } from '../../../shared/tokens';
import { CreateWalletCommand } from './create-wallet.command';

@CommandHandler(CreateWalletCommand)
export class CreateWalletHandler
  implements ICommandHandler<CreateWalletCommand>
{
  constructor(
    @Inject(TOKENS.WalletRepository)
    private readonly wallets: WalletRepository,
  ) {}

  async execute(command: CreateWalletCommand) {
    const money = Money.zero(command.currency);
    const existing = await this.wallets.findByUserId(command.userId);
    if (existing.some((w) => w.currency === money.currency)) {
      throw new ConflictError(
        `Wallet for currency ${money.currency} already exists`,
      );
    }

    const wallet = await this.wallets.create({
      userId: command.userId,
      currency: money.currency,
    });

    return {
      id: wallet.id,
      userId: wallet.userId,
      currency: wallet.currency,
      balance: wallet.balance,
      isFrozen: wallet.isFrozen,
    };
  }
}
