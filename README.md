# Mini Wallet

A NestJS + TypeScript learning portfolio for backend engineers.

You will practice:

- Clean Architecture (dependency rule)
- CQRS (`@nestjs/cqrs`)
- PostgreSQL + Prisma migrations
- ACID money movement with ledger + optimistic locking
- JWT authentication + RBAC (`JwtAuthGuard` + `RolesGuard`)
- Redis balance cache
- RabbitMQ domain events (microservices-ready pattern)
- Swagger API docs at `/docs`

## Quick start

### 1) Prerequisites

- Node.js 20+
- Docker Desktop (Postgres, Redis, RabbitMQ)

### 2) Install

```bash
cp .env.example .env
npm install
```

### 3) Start infrastructure

```bash
docker compose up -d
```

Services:

| Service  | Port        | UI / notes                |
|----------|-------------|---------------------------|
| Postgres | 5432        | `wallet` / `wallet`       |
| Redis    | 6379        | balance cache             |
| RabbitMQ | 5672, 15672 | UI user/pass: `wallet`    |

### 4) Migrate + seed

```bash
npx prisma migrate deploy
npm run prisma:seed
```

Seed accounts:

- Admin: `admin@mini-wallet.local` / `Admin123!`
- User: `user@mini-wallet.local` / `User123!`

### 5) Run API

```bash
npm run start:dev
```

- API: http://localhost:3000
- Swagger: http://localhost:3000/docs

## Learning path (read in order)

1. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — layers, CQRS, guards
2. [docs/DATABASE.md](docs/DATABASE.md) — Prisma migrations, ACID transfer, ledger
3. [docs/API.md](docs/API.md) — endpoints and Swagger walkthrough
4. [docs/MESSAGING.md](docs/MESSAGING.md) — RabbitMQ now, Kafka later
5. [docs/ROADMAP.md](docs/ROADMAP.md) — path to microservices

## Project map

```text
src/
  domain/           # Pure business rules (no Nest/Prisma)
  application/      # Commands, queries, ports (interfaces)
  infrastructure/   # Prisma, Redis, RabbitMQ, JWT adapters
  presentation/     # Controllers, DTOs, Guards
  app.module.ts
  main.ts
prisma/
  schema.prisma
  migrations/
  seed.ts
docs/
```

**Dependency rule:** `domain` ← `application` ← `infrastructure` ← `presentation`

## Useful scripts

```bash
npm run start:dev      # watch mode
npm run build
npm test               # domain unit tests
npm run test:e2e       # needs Docker + migrated DB
npm run prisma:migrate # create/apply migration in dev
npm run prisma:seed
```

## Example transfer flow

1. `POST /auth/register` (or login)
2. `POST /wallets` with `{ "currency": "IDR" }`
3. `POST /wallets/:id/deposit` with amount + `idempotencyKey`
4. `POST /transfers` between two wallets
5. `GET /wallets/:id/balance` (served from Redis after first hit)

Every successful money movement writes:

- `transactions` row
- `ledger_entries` rows (double-entry style)
- `outbox_events` row
- RabbitMQ event `wallet.*`
