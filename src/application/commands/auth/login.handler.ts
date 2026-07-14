import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { UnauthorizedError } from '../../../domain';
import { PasswordHasher } from '../../ports/password-hasher';
import { TokenService } from '../../ports/token.service';
import { UserRepository } from '../../ports/user.repository';
import { TOKENS } from '../../../shared/tokens';
import { LoginCommand } from './login.command';

@CommandHandler(LoginCommand)
export class LoginHandler implements ICommandHandler<LoginCommand> {
  constructor(
    @Inject(TOKENS.UserRepository)
    private readonly users: UserRepository,
    @Inject(TOKENS.PasswordHasher)
    private readonly hasher: PasswordHasher,
    @Inject(TOKENS.TokenService)
    private readonly tokens: TokenService,
  ) {}

  async execute(command: LoginCommand) {
    const email = command.email.trim().toLowerCase();
    const user = await this.users.findByEmail(email);
    if (!user || !user.isActive()) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const valid = await this.hasher.compare(
      command.password,
      user.passwordHash,
    );
    if (!valid) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const tokenPair = await this.tokens.issueTokenPair({
      sub: user.id,
      email: user.email,
      roles: user.roles,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        roles: user.roles,
      },
      ...tokenPair,
    };
  }
}
