# Database (Prisma + PostgreSQL + ACID)

## Why a ledger?

Never update only `wallets.balance`. Always record immutable **ledger entries**:

| Entry | Meaning |
|-------|---------|
| DEBIT | money left a wallet |
| CREDIT | money entered a wallet |

For a transfer of `2500 IDR`:

1. Debit sender wallet ledger row
2. Credit receiver wallet ledger row
3. Update both balances
4. One `transactions` row links them

This is how you audit "where did the money go?"

## Models (mental model)

- `users`, `roles`, `user_roles` — identity + RBAC
- `refresh_tokens` — hashed refresh tokens
- `wallets` — balance + `version` (optimistic lock) + `is_frozen`
- `transactions` — deposit / withdraw / transfer metadata + `idempotency_key`
- `ledger_entries` — append-only money movements
- `outbox_events` — reliable messaging hook (publish after commit)

## Migrations

Schema lives in `prisma/schema.prisma`.

Create a migration while developing:

```bash
npx prisma migrate dev --name add_something
```

Apply existing migrations (CI/prod style):

```bash
npx prisma migrate deploy
```

Generate client after schema changes:

```bash
npx prisma generate
```

Committed SQL: `prisma/migrations/20260714120000_init/migration.sql`

## ACID transfer implementation

File: `src/infrastructure/persistence/prisma-transaction.repository.ts`

Inside `prisma.$transaction(async (tx) => { ... })`:

1. `updateMany` sender where `id + version` match → increment version
2. `updateMany` receiver similarly
3. If either update affects `0` rows → throw `OptimisticLockError` (retry later)
4. Create `transactions` + `ledger_entries`
5. Insert `outbox_events`

Postgres guarantees **Atomicity**: all succeed or all roll back.

### Optimistic locking

`wallets.version` prevents lost updates when two transfers hit the same wallet:

```text
Request A reads version=3
Request B reads version=3
A writes version 3 -> 4 (ok)
B writes version 3 -> fails (0 rows) -> conflict
```

### Idempotency

Clients send `idempotencyKey`. Unique DB constraint + pre-check means safe HTTP retries:

- first call creates the transfer
- retry with same key returns the original transaction (no double spend)

## Money type

Always `Decimal(19,4)` in Postgres / Prisma. **Never** use JavaScript `number` for balances in production logic (floating point risk). Domain uses string decimals (`"1000.0000"`).

## Redis cache

`GET /wallets/:id/balance`:

1. try Redis key `wallet:balance:<id>`
2. miss → load Postgres → set TTL
3. deposit/withdraw/transfer → delete cache keys

Cache is a **read optimization**, not the source of truth.
