export class DomainError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

export class NotFoundError extends DomainError {
  constructor(resource: string, id?: string) {
    super(
      id ? `${resource} with id ${id} was not found` : `${resource} was not found`,
      'NOT_FOUND',
    );
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends DomainError {
  constructor(message: string) {
    super(message, 'CONFLICT');
    this.name = 'ConflictError';
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message = 'Unauthorized') {
    super(message, 'UNAUTHORIZED');
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = 'Forbidden') {
    super(message, 'FORBIDDEN');
    this.name = 'ForbiddenError';
  }
}

export class ValidationError extends DomainError {
  constructor(message: string) {
    super(message, 'VALIDATION_ERROR');
    this.name = 'ValidationError';
  }
}

export class InsufficientFundsError extends DomainError {
  constructor() {
    super('Insufficient wallet balance', 'INSUFFICIENT_FUNDS');
    this.name = 'InsufficientFundsError';
  }
}

export class OptimisticLockError extends DomainError {
  constructor() {
    super(
      'Wallet was modified concurrently; please retry',
      'OPTIMISTIC_LOCK',
    );
    this.name = 'OptimisticLockError';
  }
}
