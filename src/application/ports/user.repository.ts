import { RoleName, User, UserStatus } from '../../domain';

export interface CreateUserInput {
  email: string;
  passwordHash: string;
  roles?: RoleName[];
}

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  create(input: CreateUserInput): Promise<User>;
  updateStatus(userId: string, status: UserStatus): Promise<void>;
}
