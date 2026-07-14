import { ValidationError } from '../errors/domain.error';

export class Money {
  private constructor(
    public readonly amount: string,
    public readonly currency: string,
  ) {}

  static create(amount: string | number, currency: string): Money {
    const normalizedCurrency = currency.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(normalizedCurrency)) {
      throw new ValidationError('Currency must be a 3-letter ISO code');
    }

    const value =
      typeof amount === 'number' ? amount.toFixed(4) : amount.trim();
    if (!/^\d+(\.\d{1,4})?$/.test(value)) {
      throw new ValidationError('Amount must be a positive decimal with up to 4 places');
    }

    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      throw new ValidationError('Amount must be greater than zero');
    }

    return new Money(numeric.toFixed(4), normalizedCurrency);
  }

  static zero(currency: string): Money {
    return new Money('0.0000', currency.trim().toUpperCase());
  }
}
