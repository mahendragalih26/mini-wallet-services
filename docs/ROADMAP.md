# Learning roadmap

Use this repo as a curriculum, not only as a demo.

## Phase 1 — Done in this repository

- [x] NestJS + TypeScript API
- [x] Clean Architecture folders
- [x] CQRS commands/queries
- [x] Prisma + PostgreSQL + committed migrations
- [x] ACID transfer + ledger + optimistic lock + idempotency
- [x] JWT + refresh tokens + RBAC guards
- [x] Redis balance cache
- [x] RabbitMQ publisher + in-process consumer
- [x] Swagger `/docs`
- [x] Domain unit tests + transfer e2e skeleton

**Practice tasks**

1. Break a transfer deliberately (insufficient funds) and read the error code
2. Replay the same `idempotencyKey` and prove balance does not change twice
3. Freeze a wallet in Prisma (`is_frozen=true`) and observe withdraw failures
4. Watch RabbitMQ UI (`http://localhost:15672`) while transferring

## Phase 2 — Reliability & extraction

- [ ] Outbox publisher worker (cron / Nest schedule)
- [ ] DLQ for failed notifications
- [ ] Extract `notification-service` Nest app
- [ ] Add OpenTelemetry tracing (API → DB → broker)
- [ ] Rate limit login with Redis

## Phase 3 — Scale & streaming

- [ ] Introduce Kafka for `wallet.audit` stream (keep RabbitMQ for jobs)
- [ ] Read-model projection service (balance history table)
- [ ] Split `auth-service` from wallet bounded context
- [ ] Docker Compose multi-service + nginx gateway
- [ ] Add GitHub Actions CI (`build`, `migrate`, `test`)

## Phase 4 — Production hardening

- [ ] Secrets manager (not `.env` files)
- [ ] Soft delete / account recovery
- [ ] Stronger money library (`decimal.js`) end-to-end
- [ ] Chaos tests for concurrent transfers
- [ ] Kubernetes manifests (optional)

## How to study efficiently

1. Trace **one HTTP call** from controller → handler → repository → SQL
2. Draw the sequence on paper before changing code
3. Prefer small spikes (e.g. "add DLQ") over big rewrites
4. Write a failing test first when you touch money movement

When you finish Phase 2, you can honestly say you understand modular monoliths **and** how microservices grow out of clear module boundaries.
