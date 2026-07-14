export class GetWalletBalanceQuery {
  constructor(
    public readonly userId: string,
    public readonly walletId: string,
    public readonly isAdmin: boolean,
  ) {}
}
