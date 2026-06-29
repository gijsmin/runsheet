# 0015. Valkey for messaging (Streams + Pub/Sub); retire GCP Pub/Sub

## Status

Accepted — 2026-06-29. Supersedes [ADR 0008](0008-adopt-pubsub-push-as-async-target.md) (Pub/Sub push as the async
target). Realised in `@runsheet/pubsub` (Valkey providers), `apps/worker` (stream consumers), and `apps/api` (realtime
publish + SSE). The provider abstraction is preserved — only the transport changes.

## Context

GCP Pub/Sub push delivered durable triggers to the Cloud Run worker. On a single self-hosted VM (ADR 0013) GCP cannot
push to a private worker, and the in-memory provider cannot bridge separate api/worker processes. A Redis-compatible
broker (Valkey, ADR 0014) is already on the box.

## Decision

Replace GCP Pub/Sub with **Valkey** behind the existing `@runsheet/pubsub` abstraction, using the right mechanism per
job:

- **Valkey Streams** for durable worker triggers (email/billing/workspace-events). The Postgres outbox remains the
  source of truth and the backstop pollers remain the recovery path — the stream is a fast delivery trigger, never the
  only record. Handlers ack on success, leave failures pending, and reclaim idle-pending entries via `XAUTOCLAIM`.
- **Valkey Pub/Sub** for ephemeral realtime fan-out (SSE): lost if no subscriber is connected, never used for durable work.

The in-memory provider stays as the local/test fallback. Production fails fast if the local provider is selected or the
Valkey URL is missing. The GCP provider is retained transitionally and removed with the rest of the GCP stack (ADR 0016).

## Consequences

- api↔worker messaging works on the VM with no GCP dependency; realtime to browsers is unblocked (SSE).
- Streams = trigger, DB outbox = truth: a lost/corrupt stream is still recovered by the backstop.
- Raw stream/channel names never leak outside `@runsheet/pubsub`; apps use typed topics/events only.

## Alternatives considered

- **Keep GCP Pub/Sub cross-cloud (pull)** — rejected: re-introduces the GCP coupling we are removing.
- **Streams as the durable source of truth (drop the DB outbox)** — rejected: larger, riskier change; the audited DB outbox stays canonical.
- **A heavier broker (RabbitMQ/NATS/Kafka)** — rejected: Valkey already on the box covers both needs simply.
