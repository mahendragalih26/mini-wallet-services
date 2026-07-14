export class DepositCommand {
  constructor(
    public readonly userId: string,
    public readonly walletId: string,
    public readonly amount: string,
    public readonly idempotencyKey: string,
    public readonly description?: string,
  ) {}
}
