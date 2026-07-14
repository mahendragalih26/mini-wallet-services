export class TransferCommand {
  constructor(
    public readonly userId: string,
    public readonly fromWalletId: string,
    public readonly toWalletId: string,
    public readonly amount: string,
    public readonly idempotencyKey: string,
    public readonly description?: string,
  ) {}
}
