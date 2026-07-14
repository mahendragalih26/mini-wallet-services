export class GetMyTransactionsQuery {
  constructor(
    public readonly userId: string,
    public readonly limit = 50,
  ) {}
}
