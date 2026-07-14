import { Money, Wallet, InsufficientFundsError } from './index';

describe('Money value object', () => {
  it('normalizes currency and amount', () => {
    const money = Money.create('100.5', 'idr');
    expect(money.currency).toBe('IDR');
    expect(money.amount).toBe('100.5000');
  });

  it('rejects non-positive amounts', () => {
    expect(() => Money.create('0', 'IDR')).toThrow();
  });
});

describe('Wallet domain entity', () => {
  const base = () =>
    Wallet.create({
      id: 'w1',
      userId: 'u1',
      currency: 'IDR',
      balance: '100.0000',
      version: 0,
      isFrozen: false,
    });

  it('credits and debits with ledger-ready balances', () => {
    const wallet = base();
    expect(wallet.credit(Money.create('50', 'IDR'))).toBe('150.0000');
    expect(wallet.debit(Money.create('25', 'IDR'))).toBe('125.0000');
  });

  it('blocks overdraft', () => {
    const wallet = base();
    expect(() => wallet.debit(Money.create('200', 'IDR'))).toThrow(
      InsufficientFundsError,
    );
  });
});
