import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  CreateWalletCommand,
  DepositCommand,
  GetMyWalletsQuery,
  GetWalletBalanceQuery,
  WithdrawCommand,
} from '../../application';
import { CurrentUser, AuthUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateWalletDto, MoneyMovementDto } from './dto/wallet.dto';

@ApiTags('wallets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('USER', 'ADMIN')
@Controller('wallets')
export class WalletsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a wallet for the current user' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateWalletDto) {
    return this.commandBus.execute(
      new CreateWalletCommand(user.userId, dto.currency),
    );
  }

  @Get('me')
  @ApiOperation({ summary: 'List wallets owned by the current user' })
  me(@CurrentUser() user: AuthUser) {
    return this.queryBus.execute(new GetMyWalletsQuery(user.userId));
  }

  @Get(':id/balance')
  @ApiOperation({ summary: 'Get wallet balance (Redis-cached)' })
  balance(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.queryBus.execute(
      new GetWalletBalanceQuery(
        user.userId,
        id,
        user.roles.includes('ADMIN'),
      ),
    );
  }

  @Post(':id/deposit')
  @ApiOperation({ summary: 'Deposit funds (ACID + ledger)' })
  deposit(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MoneyMovementDto,
  ) {
    return this.commandBus.execute(
      new DepositCommand(
        user.userId,
        id,
        dto.amount,
        dto.idempotencyKey,
        dto.description,
      ),
    );
  }

  @Post(':id/withdraw')
  @ApiOperation({ summary: 'Withdraw funds (ACID + ledger)' })
  withdraw(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MoneyMovementDto,
  ) {
    return this.commandBus.execute(
      new WithdrawCommand(
        user.userId,
        id,
        dto.amount,
        dto.idempotencyKey,
        dto.description,
      ),
    );
  }
}
