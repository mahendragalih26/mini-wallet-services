import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { TransactionRepository } from '../../ports/transaction.repository';
import { TOKENS } from '../../../shared/tokens';
import { GetMyTransactionsQuery } from './get-my-transactions.query';

@QueryHandler(GetMyTransactionsQuery)
export class GetMyTransactionsHandler
  implements IQueryHandler<GetMyTransactionsQuery>
{
  constructor(
    @Inject(TOKENS.TransactionRepository)
    private readonly transactions: TransactionRepository,
  ) {}

  async execute(query: GetMyTransactionsQuery) {
    return this.transactions.findByUserId(query.userId, query.limit);
  }
}
