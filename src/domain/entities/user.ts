export type RoleName = 'USER' | 'ADMIN';

export type UserStatus = 'ACTIVE' | 'SUSPENDED';

export interface UserProps {
  id: string;
  email: string;
  passwordHash: string;
  status: UserStatus;
  roles: RoleName[];
}

export class User {
  private constructor(private readonly props: UserProps) {}

  static create(props: UserProps): User {
    return new User(props);
  }

  get id(): string {
    return this.props.id;
  }

  get email(): string {
    return this.props.email;
  }

  get passwordHash(): string {
    return this.props.passwordHash;
  }

  get status(): UserStatus {
    return this.props.status;
  }

  get roles(): RoleName[] {
    return [...this.props.roles];
  }

  isActive(): boolean {
    return this.props.status === 'ACTIVE';
  }

  hasRole(role: RoleName): boolean {
    return this.props.roles.includes(role);
  }
}
