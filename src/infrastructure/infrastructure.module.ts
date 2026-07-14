import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CqrsModule } from '@nestjs/cqrs';
import { JwtModule } from '@nestjs/jwt';
import { CommandHandlers, QueryHandlers } from '../application';
import { TOKENS } from '../shared/tokens';
import { PrismaService } from './prisma/prisma.service';
import { PrismaUnitOfWork } from './prisma/prisma-unit-of-work';
import { PrismaUserRepository } from './persistence/prisma-user.repository';
import { PrismaWalletRepository } from './persistence/prisma-wallet.repository';
import { PrismaTransactionRepository } from './persistence/prisma-transaction.repository';
import { BcryptPasswordHasher } from './security/bcrypt-password.hasher';
import { JwtTokenService } from './security/jwt-token.service';
import { RedisCacheService } from './cache/redis-cache.service';
import { RabbitMqEventPublisher } from './messaging/rabbitmq-event.publisher';
import { NotificationConsumer } from './messaging/notification.consumer';

const providers = [
  PrismaService,
  NotificationConsumer,
  ...CommandHandlers,
  ...QueryHandlers,
  { provide: TOKENS.UserRepository, useClass: PrismaUserRepository },
  { provide: TOKENS.WalletRepository, useClass: PrismaWalletRepository },
  {
    provide: TOKENS.TransactionRepository,
    useClass: PrismaTransactionRepository,
  },
  { provide: TOKENS.UnitOfWork, useClass: PrismaUnitOfWork },
  { provide: TOKENS.PasswordHasher, useClass: BcryptPasswordHasher },
  { provide: TOKENS.TokenService, useClass: JwtTokenService },
  { provide: TOKENS.CacheService, useClass: RedisCacheService },
  { provide: TOKENS.EventPublisher, useClass: RabbitMqEventPublisher },
];

@Module({
  imports: [
    ConfigModule,
    CqrsModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      }),
    }),
  ],
  providers,
  exports: [
    CqrsModule,
    PrismaService,
    TOKENS.TokenService,
    TOKENS.UserRepository,
    TOKENS.WalletRepository,
    TOKENS.TransactionRepository,
    TOKENS.CacheService,
    TOKENS.EventPublisher,
  ],
})
export class InfrastructureModule {}
