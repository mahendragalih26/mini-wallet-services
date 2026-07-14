export const TOKENS = {
  UserRepository: Symbol('UserRepository'),
  WalletRepository: Symbol('WalletRepository'),
  TransactionRepository: Symbol('TransactionRepository'),
  UnitOfWork: Symbol('UnitOfWork'),
  PasswordHasher: Symbol('PasswordHasher'),
  TokenService: Symbol('TokenService'),
  CacheService: Symbol('CacheService'),
  EventPublisher: Symbol('EventPublisher'),
} as const;
