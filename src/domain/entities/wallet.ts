import {
  ForbiddenError,
  InsufficientFundsError,
  ValidationError,
} from '../errors/domain.error';
import { Money } from '../value-objects/money';

export interface WalletProps {
  id: string;
  userId: string;
  currency: string;
  balance: string;
  version: number;
  isFrozen: boolean;
}

export class Wallet {
  private constructor(private props: WalletProps) {}

  static create(props: WalletProps): Wallet {
    return new Wallet({
      ...props,
      currency: props.currency.toUpperCase(),
      balance: Number(props.balance).toFixed(4),
    });
  }

  get id(): string {
    return this.props.id;
  }

  get userId(): string {
    return this.props.userId;
  }

  get currency(): string {
    return this.props.currency;
  }

  get balance(): string {
    return this.props.balance;
  }

  get version(): number {
    return this.props.version;
  }

  get isFrozen(): boolean {
    return this.props.isFrozen;
  }

  assertOwnedBy(userId: string): void {
    if (this.props.userId !== userId) {
      throw new ForbiddenError('You do not own this wallet');
    }
  }

  assertOperable(): void {
    if (this.props.isFrozen) {
      throw new ForbiddenError('Wallet is frozen');
    }
  }

  credit(money: Money): string {
    this.assertSameCurrency(money);
    this.assertOperable();
    const next = Number(this.props.balance) + Number(money.amount);
    this.props.balance = next.toFixed(4);
    return this.props.balance;
  }

  debit(money: Money): string {
    this.assertSameCurrency(money);
    this.assertOperable();
    const next = Number(this.props.balance) - Number(money.amount);
    if (next < 0) {
      throw new InsufficientFundsError();
    }
    this.props.balance = next.toFixed(4);
    return this.props.balance;
  }

  private assertSameCurrency(money: Money): void {
    if (money.currency !== this.props.currency) {
      throw new ValidationError(
        `Currency mismatch: wallet=${this.props.currency}, money=${money.currency}`,
      );
    }
  }
}
