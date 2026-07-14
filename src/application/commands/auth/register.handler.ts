import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { ConflictError, ValidationError } from '../../../domain';
import { PasswordHasher } from '../../ports/password-hasher';
import { TokenService } from '../../ports/token.service';
import { UserRepository } from '../../ports/user.repository';
import { TOKENS } from '../../../shared/tokens';
import { RegisterCommand } from './register.command';

@CommandHandler(RegisterCommand)
export class RegisterHandler implements ICommandHandler<RegisterCommand> {
  constructor(
    @Inject(TOKENS.UserRepository)
    private readonly users: UserRepository,
    @Inject(TOKENS.PasswordHasher)
    private readonly hasher: PasswordHasher,
    @Inject(TOKENS.TokenService)
    private readonly tokens: TokenService,
  ) {}

  async execute(command: RegisterCommand) {
    const email = command.email.trim().toLowerCase();
    if (!email.includes('@')) {
      throw new ValidationError('Invalid email');
    }
    if (command.password.length < 8) {
      throw new ValidationError('Password must be at least 8 characters');
    }

    const existing = await this.users.findByEmail(email);
    if (existing) {
      throw new ConflictError('Email is already registered');
    }

    const passwordHash = await this.hasher.hash(command.password);
    const user = await this.users.create({
      email,
      passwordHash,
      roles: ['USER'],
    });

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
