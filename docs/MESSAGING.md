# Messaging (RabbitMQ → Kafka → microservices)

## What this repo does today

After a successful deposit / withdraw / transfer:

1. Handler publishes a domain event (`wallet.deposited`, `wallet.withdrawn`, `wallet.transferred`)
2. Publisher sends to RabbitMQ topic exchange `wallet.events`
3. In-process `NotificationConsumer` binds queue `wallet.notifications` to `wallet.#` and logs the event

Files:

- `src/infrastructure/messaging/rabbitmq-event.publisher.ts`
- `src/infrastructure/messaging/notification.consumer.ts`
- Outbox row also written in the same DB transaction (`outbox_events`)

If RabbitMQ is down, the API still works and logs `[event-fallback]`.

## RabbitMQ concepts (learn these)

| Concept | In this project |
|---------|-----------------|
| Exchange | `wallet.events` (topic) |
| Routing key | event type, e.g. `wallet.transferred` |
| Queue | `wallet.notifications` |
| Binding | `wallet.#` (all wallet events) |
| Ack | consumer `ack`s after processing |

Suggested next practice:

1. Add a dead-letter exchange/queue for failed notifications
2. Move `NotificationConsumer` into `apps/notification-service`
3. Publish only via an outbox worker (poll `outbox_events` where `status=PENDING`)

## Outbox pattern (important)

Publishing to RabbitMQ **after** DB commit can still lose messages if the process crashes between commit and publish.

Safer flow:

1. Inside DB transaction: write business rows + `outbox_events`
2. Background worker publishes pending outbox rows
3. Mark `PUBLISHED`

This repo writes the outbox row already — extending the worker is a great Phase-2 exercise ([ROADMAP.md](./ROADMAP.md)).

## RabbitMQ vs Kafka

| | RabbitMQ | Kafka |
|-|----------|-------|
| Mental model | message broker / queues | distributed log |
| Best for | task fan-out, retries, routing | high-throughput event streams, replay |
| Consumer model | competing consumers on a queue | consumer groups + offsets |
| Learning curve | gentler | steeper (partitions, offsets, compaction) |
| When to choose | notifications, async jobs | audit stream, analytics, many independent consumers needing history |

**Rule of thumb for learners:** start with RabbitMQ for commands/notifications; add Kafka when you need a durable, replayable event log.

## Extracting a microservice

Today:

```text
[API process]
  TransferHandler -> RabbitMQ -> NotificationConsumer (same process)
```

Tomorrow:

```text
[wallet-api] --wallet.transferred--> [RabbitMQ] --> [notification-service]
```

Steps:

1. Keep event payload stable (`eventType` + `payload`)
2. Copy consumer code into a new Nest app
3. Point it at the same exchange/queue
4. Remove in-process consumer from the API

That is the smallest honest path from monolith to microservices.
