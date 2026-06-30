# 0008. Pub/Sub push as the async messaging layer

## Status

Superseded — 2026-06-29 by [ADR 0015](0015-valkey-messaging.md).

> Originally accepted 2026-05-29 (implemented as `@runsheet/pubsub`). The transport is now **Valkey** (Streams +
> Pub/Sub) behind the same `@runsheet/pubsub` abstraction — GCP Pub/Sub is gone. The decision below is retained for
> history.

## Context

Async work needs a provider-agnostic, broker-backed delivery path that
application code can use without binding to a specific backend. The `worker` is
an always-on process that runs the domain-event relay and the email/billing
outbox drains (Postgres is the source of truth for that state). The hosting
target wants a `worker` that can eventually scale to zero, triggered by
**Pub/Sub push** — but the always-on loops block `min:0`, and not all work suits
a broker.

## Decision

Adopt **GCP Pub/Sub push**, accessed through the provider-agnostic
**`@runsheet/pubsub`** package, as the async messaging layer. The package
provides typed topic contracts (Zod-validated), a message envelope, a
`PubSubPublisher` interface, a GCP provider, an in-memory test provider, and a
Fastify push-route helper the worker mounts. Producers (`api`) and handlers
(`worker`) depend on the provider-agnostic interface, not on a specific backend,
so AWS/NATS/Redis/Postgres providers can be added later without touching
application code.

Migrate **incrementally** and classify each kind of work first (short async
delivery → Pub/Sub push; scheduled → Cloud Scheduler + Pub/Sub; durable
workflows → keep Postgres as truth; the domain-event relay and outbox drains →
stay Postgres-driven). Topic names are stable, versioned, and identical across
GCP projects (no environment prefix).

## Consequences

- Enables `worker` scale-to-zero **only** after the always-on relay/outbox/
  reconciliation loops move to push/Scheduler; until then prd `worker` needs
  min-1.
- Pub/Sub stays delivery/retry/fan-out; durable state stays in Postgres;
  handlers must be idempotent (at-least-once).
- No Redis. DLQs/retry tuning are a later refinement.
- For publishes that must be consistent with a DB transaction, use the outbox
  pattern (publish after commit) rather than publishing inside the transaction.

## Alternatives considered

- **Migrate everything to Pub/Sub at once** — rejected: risky, and the
  relay/outbox drains don't map cleanly.
- **Keep all async work Postgres-polled** — viable, but not provider-agnostic
  and offers no scale-to-zero path for the worker.
