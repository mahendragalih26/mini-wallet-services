import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { InfrastructureModule } from './infrastructure/infrastructure.module';
import { AuthController } from './presentation/auth/auth.controller';
import { WalletsController } from './presentation/wallets/wallets.controller';
import { TransfersController } from './presentation/transfers/transfers.controller';
import { TransactionsController } from './presentation/transactions/transactions.controller';
import { AdminController } from './presentation/admin/admin.controller';
import { JwtAuthGuard } from './presentation/auth/jwt-auth.guard';
import { RolesGuard } from './presentation/auth/roles.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),
    InfrastructureModule,
  ],
  controllers: [
    AuthController,
    WalletsController,
    TransfersController,
    TransactionsController,
    AdminController,
  ],
  providers: [JwtAuthGuard, RolesGuard],
})
export class AppModule {}
