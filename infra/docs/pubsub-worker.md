# Pub/Sub & Worker

This area has a **current, implemented baseline** and a **target** that still
differ. Read the current-state section before assuming the diagrams describe
today.

## 1. Current state (today)

Async messaging goes through **`@runsheet/pubsub`** — a provider-agnostic
package (typed topic contracts, a message envelope, a publisher interface, a GCP
Pub/Sub provider, and an in-memory test provider). `api` publishes; `worker`
receives GCP Pub/Sub **push** deliveries on a small Fastify server and dispatches
them to typed handlers under `apps/worker/src/handlers/`.

The `worker` is an **always-on process** that also runs several Postgres-backed
loops (authoritative detail: [`docs/dev/async-jobs-and-events.md`](../../docs/dev/async-jobs-and-events.md)):

- the **domain-event relay** polling `domain_events` (`FOR UPDATE SKIP LOCKED`, leases, dead-letter).
- **email outbox** and **billing action outbox** drains.
- **over-limit reconciliation** loop.
- the **`@runsheet/pubsub` GCP push consumer** (enabled by `PUBSUB_GCP_PUSH_ENABLED`).

**Postgres is the source of truth.** Outbox/relay rows live in Postgres; Pub/Sub
is delivery/retry/fan-out, not truth. "No Redis" remains a standing rule.

## 2. Target (Decided direction, non-urgent)

```mermaid
flowchart LR
  api[api] -->|publish| t1[[topic: email]]
  api --> t2[[topic: contact-form]]
  api --> t3[[topic: analytics]]
  api --> t4[[topic: workspace-events]]
  t1 & t2 & t3 & t4 -->|push| worker[worker Cloud Run]
  worker -->|2xx on success| ack[(ack)]
  worker --> db[(Postgres - job state / truth)]
```

- `api` publishes messages to Pub/Sub topics via `@runsheet/pubsub`.
- A Pub/Sub **push** subscription calls the `worker` Cloud Run service over HTTP.
- The worker processes and returns **`2xx`** on success (non-`2xx` → Pub/Sub retries).
- **Handlers must be idempotent** — Pub/Sub guarantees at-least-once.
- Pub/Sub is **delivery/retry/fan-out only**. Durable job state stays in Postgres.

Likely topics: `email`, `contact-form`, `analytics`, `workspace-events`; later
`exports`, `webhooks`. Topic names are stable, versioned, and identical across
GCP projects (no environment prefix).

## 3. Migration is not "move everything to Pub/Sub" (Decided)

Classify each kind of work first:

| Work kind | Example | Target mechanism |
| --- | --- | --- |
| Short async delivery | send an email, post a webhook | **Good Pub/Sub push candidate** |
| Scheduled / repeating | periodic reconciliation, retries sweep | **Cloud Scheduler → Pub/Sub → push** |
| Durable workflow w/ DB state | multi-step order processing | **Keep Postgres as truth**; Pub/Sub only signals |
| Outbox relay | `domain_events`, `email_outbox` drains | **May stay Postgres-driven** unless refactored |

The real driver to migrate more work onto Pub/Sub is wanting `worker` to scale
to zero on cost/operational grounds — the always-on outbox/relay/reconciliation
loops are what block that today. Until they move to Pub/Sub push + Cloud
Scheduler, **prd `worker` stays min `1` (current beta reality); min `0` is the
post-migration target** (see the caveat in [cloud-run.md](cloud-run.md)).

## 4. Provider-agnostic seam (Decided)

`@runsheet/pubsub` is the backend-agnostic boundary, so the broker can change
without touching producers or handlers:

- The `PubSubPublisher` interface (produce) and typed `MessageHandler`s (consume)
  are what application code depends on — never a provider SDK.
- The GCP provider lives under `@runsheet/pubsub/providers/gcp`; an in-memory
  provider backs tests. Add AWS / NATS / etc. providers under `providers/`
  without touching producers or handlers. **Not** Redis.
- Producers (`api`) and handlers (`worker`) depend on the interface, not the
  provider; `@google-cloud/pubsub` is imported only inside the package.

## 5. Dead-letter & retries (Deferred detail)

- **Initial:** basic push subscriptions with Pub/Sub's default retry/backoff.
- **Later:** dead-letter topics, tuned retry policy, max-delivery-attempts, and
  an alert on DLQ message count (see [observability.md](observability.md)).

## 6. Idempotency rules (Decided)

- Handlers must tolerate redelivery (at-least-once). Key off a stable message id
  or a natural business key (`message.id` / `message.metadata`).
- Slow or external work triggered by a domain event should publish a
  `@runsheet/pubsub` message and return quickly — treat the relay as a fan-out
  signal, not a place to host business logic (per the async-jobs doc).
- See [ADR 0008](../adr/0008-adopt-pubsub-push-as-async-target.md).
