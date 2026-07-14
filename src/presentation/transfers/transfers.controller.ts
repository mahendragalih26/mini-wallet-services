import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { TransferCommand } from '../../application';
import { CurrentUser, AuthUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { TransferDto } from '../wallets/dto/wallet.dto';

@ApiTags('transfers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('USER', 'ADMIN')
@Controller('transfers')
export class TransfersController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post()
  @ApiOperation({
    summary: 'ACID transfer between wallets with ledger entries',
  })
  transfer(@CurrentUser() user: AuthUser, @Body() dto: TransferDto) {
    return this.commandBus.execute(
      new TransferCommand(
        user.userId,
        dto.fromWalletId,
        dto.toWalletId,
        dto.amount,
        dto.idempotencyKey,
        dto.description,
      ),
    );
  }
}
