# Architecture

This project is a **modular monolith** shaped for learning. Boundaries are clear so you can later extract microservices without rewriting domain logic.

## Clean Architecture layers

```text
┌──────────────────────────────────────────────┐
│ presentation (controllers, DTOs, guards)     │
├──────────────────────────────────────────────┤
│ application (commands/queries/handlers/ports)│
├──────────────────────────────────────────────┤
│ domain (entities, value objects, errors)     │
├──────────────────────────────────────────────┤
│ infrastructure (Prisma, Redis, RabbitMQ, JWT)│
└──────────────────────────────────────────────┘
```

### Dependency rule

- `domain` knows nothing about Nest, HTTP, Prisma, Redis, or RabbitMQ.
- `application` depends on `domain` + **ports** (interfaces).
- `infrastructure` implements those ports.
- `presentation` only dispatches commands/queries.

Why this matters: you can swap Redis for Memcached, or Prisma for another ORM, without touching transfer business rules.

## CQRS

CQRS = **Command Query Responsibility Segregation**.

| Side | NestJS type | Examples |
|------|-------------|----------|
| Write | `Command` + `CommandHandler` | Register, Deposit, Transfer |
| Read | `Query` + `QueryHandler` | Get balance, list wallets |

Money movement never lives in a giant `WalletService`. Each use case is one handler file — easier to reason about and test.

Key folders:

- `src/application/commands/**`
- `src/application/queries/**`
- `src/application/ports/**`

Controllers look like:

```ts
return this.commandBus.execute(new TransferCommand(...));
```

## AuthN / AuthZ (JWT + RBAC)

1. Login/register issues:
   - short-lived **access JWT**
   - opaque **refresh token** (SHA-256 hash stored in DB)
2. `JwtAuthGuard` validates `Authorization: Bearer <token>`
3. `RolesGuard` + `@Roles('ADMIN')` enforce RBAC

Roles:

- `USER` — own wallets, transfers, history
- `ADMIN` — `/admin/wallets`

Stack on protected routes:

```ts
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('USER', 'ADMIN')
```

## Module map (monolith boundaries)

| Module area | Responsibility | Future service |
|-------------|----------------|----------------|
| Auth | register/login/refresh | auth-service |
| Wallets | create/deposit/withdraw/balance | wallet-service |
| Transfers | ACID P2P transfer | wallet-service / ledger-service |
| Notifications | consume RabbitMQ events | notification-service |
| Admin | cross-user reads | admin-bff |

## Request lifecycle (transfer)

```mermaid
sequenceDiagram
  participant Client
  participant Controller
  participant TransferHandler
  participant Prisma
  participant Redis
  participant RabbitMQ

  Client->>Controller: POST /transfers + JWT
  Controller->>TransferHandler: TransferCommand
  TransferHandler->>Prisma: ACID transaction
  Note over Prisma: optimistic lock wallets, write txn + ledger + outbox
  TransferHandler->>Redis: invalidate balances
  TransferHandler->>RabbitMQ: wallet.transferred
  TransferHandler-->>Client: TransferResult
```

## Where to read next

- Money correctness → [DATABASE.md](./DATABASE.md)
- Events / microservices → [MESSAGING.md](./MESSAGING.md)
- HTTP surface → [API.md](./API.md)
