import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { TokenService } from '../../ports/token.service';
import { TOKENS } from '../../../shared/tokens';
import { RefreshTokenCommand } from './refresh-token.command';

@CommandHandler(RefreshTokenCommand)
export class RefreshTokenHandler
  implements ICommandHandler<RefreshTokenCommand>
{
  constructor(
    @Inject(TOKENS.TokenService)
    private readonly tokens: TokenService,
  ) {}

  async execute(command: RefreshTokenCommand) {
    return this.tokens.rotateRefreshToken(command.refreshToken);
  }
}
