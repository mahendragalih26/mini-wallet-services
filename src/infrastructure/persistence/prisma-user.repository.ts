import { Injectable } from '@nestjs/common';
import { RoleName, User, UserStatus } from '../../domain';
import {
  CreateUserInput,
  UserRepository,
} from '../../application/ports/user.repository';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({
      where: { email },
      include: { roles: { include: { role: true } } },
    });
    return row ? this.toDomain(row) : null;
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({
      where: { id },
      include: { roles: { include: { role: true } } },
    });
    return row ? this.toDomain(row) : null;
  }

  async create(input: CreateUserInput): Promise<User> {
    const roleNames = input.roles ?? ['USER'];
    const roles = await this.prisma.role.findMany({
      where: { name: { in: roleNames } },
    });

    const row = await this.prisma.user.create({
      data: {
        email: input.email,
        passwordHash: input.passwordHash,
        roles: {
          create: roles.map((role) => ({ roleId: role.id })),
        },
      },
      include: { roles: { include: { role: true } } },
    });

    return this.toDomain(row);
  }

  async updateStatus(userId: string, status: UserStatus): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { status },
    });
  }

  private toDomain(row: {
    id: string;
    email: string;
    passwordHash: string;
    status: UserStatus;
    roles: { role: { name: RoleName } }[];
  }): User {
    return User.create({
      id: row.id,
      email: row.email,
      passwordHash: row.passwordHash,
      status: row.status,
      roles: row.roles.map((r) => r.role.name),
    });
  }
}
