import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { RoleName } from '../../domain';

export interface AuthUser {
  userId: string;
  email: string;
  roles: RoleName[];
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => {
    const request = ctx.switchToHttp().getRequest<{ user: AuthUser }>();
    return request.user;
  },
);
