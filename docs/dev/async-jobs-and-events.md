# Async Messaging and Outbox Workers

This document describes the async foundation shared by the API and worker.

> **Transport is Valkey Streams** ([ADR 0015](../../infra/adr/0015-valkey-messaging.md)).
> The worker consumes `@runsheet/pubsub` Valkey-stream triggers to process email /
> billing outbox rows in sub-second time, with the **DB outbox as the source of
> truth** and a low-frequency outbox **backstop poller** as the durability net. See
> [`docs/pubsub-migration.md`](../pubsub-migration.md) for the model, the
> publish-failure tradeoff, and recovery. The domain-event relay code is removed;
> the physical `domain_events` table remains until an owner-authored DROP
> migration.

## Ownership

- `apps/api` is a producer. It owns HTTP and GraphQL request handling, writes
  business data through `@runsheet/database`, publishes messages through
  `@runsheet/pubsub`, and inserts existing outbox rows. It does not start
  polling/background worker loops.
- `apps/worker` is a consumer. Its primary trigger is a `@runsheet/pubsub`
  **Valkey stream** delivery: it processes a single `email_outbox` /
  `billing_action_outbox` row by id when `email.send.requested.v1` /
  `billing.action.requested.v1` arrives. A low-frequency outbox **backstop poller**
  recovers any row a stream trigger missed. It also runs over-limit reconciliation
  (a scheduled recompute with no event source). It does not run a `domain_events`
  relay; that code has been removed.
- `@runsheet/database` owns Drizzle schema, persisted enums, repositories, the
  database provider, DB types, migrations, and Drizzle config.
- `@runsheet/pubsub` is the provider-agnostic messaging package: typed topic
  contracts, the message envelope, the publisher interface, the **Valkey** provider
  (Streams + Pub/Sub — the deployed transport), and an in-memory test provider.
- `@runsheet/email` owns email rendering/provider code plus the email outbox
  worker runtime and outbox body helpers.
- `@runsheet/billing` owns Stripe client code, billing action constants, sync
  billing summary helpers, billing action outbox runtime, and over-limit
  recompute/reconciliation runtime.
`apps/worker` must not import `apps/api`. Packages must not import apps and must
not use app-local `@/` aliases.

## When To Use What

Use a `@runsheet/pubsub` message when work can happen after commit and needs
broker-backed delivery, retries, or fan-out to a separate consumer. Producers
call `publisher.publish(topicKey, payload, options)`; the worker receives Valkey
stream deliveries and dispatches them to the typed handlers under
`apps/worker/src/handlers/`. Handlers must be idempotent (at-least-once
delivery). For a publish that must be consistent with a DB transaction, prefer
the outbox pattern (publish after commit from a dispatcher) — see
`packages/pubsub/README.md`.

Use `email_outbox` for transactional email delivery. API request handlers render
and enqueue rows; `apps/worker` decrypts token-bearing bodies and sends them
through the configured mail provider.

Use `billing_action_outbox` for deferred Stripe billing actions. API request
handlers enqueue intent rows; `apps/worker` owns dispatch, retries, reclaiming
stale processing rows, and Stripe calls.

Over-limit reconciliation remains a setInterval-style worker loop in
`apps/worker`.

Use `@runsheet/pubsub` for all messaging — do not reach for another async
infrastructure. The deployed transport is Valkey (already on the VM); provider
SDKs live only inside that package.

## Messaging (`@runsheet/pubsub`)

`@runsheet/pubsub` is the provider-agnostic messaging layer (it replaces the
former pg-boss job queue). Topics are defined in `packages/pubsub/src/registry.ts`
as a stable, versioned name plus a Zod payload schema. The publisher validates
the payload, wraps it in a versioned envelope, and hands it to the configured
provider — **Valkey** in deployed environments (`XADD` to a per-channel stream),
in-memory in dev/test.

The worker consumes each Valkey stream with a **consumer group** (`XREADGROUP`)
and dispatches every entry to the typed handler in `apps/worker/src/handlers/`
(one file per topic). On success it `XACK`s; a handler error leaves the entry
pending (reclaimed later via `XAUTOCLAIM`), while decode errors, unknown topics,
and invalid payloads are dropped so they are not retried forever. Delivery is
at-least-once.

Delivery is at-least-once, so handlers MUST be idempotent (dedupe on
`message.id` / `message.metadata.correlationId`). Publishing is not
transactional; for delivery that must be consistent with a DB write, use the
outbox pattern (insert a row in the transaction, publish after commit). See
`packages/pubsub/README.md` for the full publisher/handler/outbox guidance.

The `email_outbox` and `billing_action_outbox` flows use exactly that outbox
trigger. The API writes the durable row in the request transaction, then
best-effort publishes `email.send.requested.v1` / `billing.action.requested.v1`
with `{ outboxId, workspaceId? }` after commit. The worker's `emailSendRequested`
/ `billingActionRequested` handlers load the row by id (the repos' `claimById`)
and run the existing send/dispatch logic idempotently. Already-settled rows are
no-ops; fresh `processing` locks redeliver until the lease expires, then
`claimById` reclaims the stale lock by id. A post-commit publish failure leaves a
committed row that the **outbox backstop poller** drains on its next sweep (the
failure is logged with `event: "pubsub.publish_failed"` as an alerting signal).
Stateful handlers receive their DB/provider deps via `createPubSubHandlers(deps)`
in `apps/worker/src/server.ts`. See `docs/pubsub-migration.md` for the model and
the publish-failure tradeoff.

## Environment

API:

- `RUNSHEET_EVENTS_PROVIDER` selects the transport (`valkey` in production, the
  in-memory `local` provider otherwise — a safe no-op publish in dev/test).
  `RUNSHEET_VALKEY_URL` is required when the provider is `valkey`.
- API still needs the email enqueue/health values it reads at request time:
  `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME`, `MAIL_REPLY_TO`,
  `HMAC_INTERNAL_SECRET`,
  `MAIL_PUBLIC_API_ORIGIN`, `ENCRYPTION_SECRET`,
  `TOKEN_SECRET`, and `DASHBOARD_ORIGIN`.
- API still needs Stripe request-time/webhook values:
  `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and the configured
  `STRIPE_PRICE_*` values.

Worker:

- `DATABASE_URL` is required.
- `DATABASE_POOL_MAX`, `DATABASE_IDLE_TIMEOUT_S`, `DATABASE_CONNECT_TIMEOUT_S`,
  and `DATABASE_STATEMENT_TIMEOUT_MS` tune the Postgres pool.
- `WORKER_HEALTH_ENABLED` (default `true`), `WORKER_HEALTH_PORT` (default
  `3001`), and `WORKER_HEALTH_HOST` (default `0.0.0.0`) configure the health
  server.
- `RUNSHEET_EVENTS_PROVIDER` (`valkey` in production) and `RUNSHEET_VALKEY_URL`
  configure the Valkey stream consumer. `EMAIL_OUTBOX_BACKSTOP_ENABLED` /
  `BILLING_OUTBOX_BACKSTOP_ENABLED` (on by default outside tests) gate the
  low-frequency durability backstop pollers, and
  `EMAIL_OUTBOX_BACKSTOP_POLL_INTERVAL_MS` /
  `BILLING_OUTBOX_BACKSTOP_POLL_INTERVAL_MS` (default 60s) set their cadence.
- `EMAIL_WORKER_ENABLED` gates email push-handler provider validation and
  defaults to `true` in development/production and `false` in tests.
- `MAIL_PROVIDER`, `RESEND_API_KEY`, and
  `ENCRYPTION_SECRET` are used by the email push handler. Production
  requires a non-capture provider, a provider credential, and a body encryption
  key when `EMAIL_WORKER_ENABLED=true`. `ENCRYPTION_SECRET` is set
  once in the repo-root `.env` and shared by both services — the API encrypts at
  enqueue, the worker decrypts before sending, and mismatched keys would silently
  make sensitive token emails undeliverable.
- `MAIL_WORKER_LEASE_SECONDS` controls when a redelivered email trigger may
  reclaim a row left `processing` by a crashed attempt.
- `BILLING_OUTBOX_WORKER_ENABLED` gates billing push-handler Stripe validation
  and defaults to `true` in development/production and `false` in tests.
- `BILLING_OUTBOX_WORKER_LEASE_SECONDS` controls when a redelivered billing
  trigger may reclaim a row left `processing` by a crashed attempt.
- `BILLING_OUTBOX_WORKER_MAX_ATTEMPTS` controls billing action retry/exhaust
  semantics.
- `STRIPE_SECRET_KEY` is required in production when
  `BILLING_OUTBOX_WORKER_ENABLED=true`.
- `BILLING_OVER_LIMIT_RECONCILIATION_ENABLED` controls the over-limit
  reconciliation loop. It defaults to `true` in development/production and
  `false` in tests.
- The worker temporarily treats legacy disable flags as overrides:
  `MAIL_WORKER_INPROCESS=false`, `BILLING_OUTBOX_WORKER_INPROCESS=false`, and
  `BILLING_OVER_LIMIT_RECONCILIATION_WORKER_INPROCESS=false` disable their
  equivalent worker behavior even when the new worker flag is enabled.

## Deployment

The repo ships no deployment artifacts (no Dockerfile, Procfile, fly.toml, or
compose file); create them per your platform from the requirements below. The
key invariant: a deployment that runs only the API is incomplete — Valkey stream
handling for email/billing outbox rows and over-limit reconciliation live in the
worker.

Two process types:

| Process | Start command | Inbound | Health |
| --- | --- | --- | --- |
| `api` (web) | `pnpm --filter @runsheet/api start` | HTTP `PORT` (default 3000) | `GET /readiness` |
| `worker` (background) | `pnpm --filter @runsheet/worker start` | none public; HTTP for probes; connects out to Valkey + Postgres | `GET /health` (liveness), `GET /ready` (readiness) on `WORKER_HEALTH_PORT` (default 3001) |

Per-process required env:

- Both: `DATABASE_URL`.
- `api`: `TOKEN_SECRET`, `DASHBOARD_ORIGIN`,
  the `MAIL_*` enqueue/health values, the S3 values, the Stripe
  request-time/webhook values (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
  `STRIPE_PRICE_*`), and — to publish — `RUNSHEET_EVENTS_PROVIDER=valkey` with
  `RUNSHEET_VALKEY_URL`.
- `worker`: `MAIL_PROVIDER` + `RESEND_API_KEY` + `ENCRYPTION_SECRET`
  (matching the API), `STRIPE_SECRET_KEY`, the worker feature flags, and — to
  consume the Valkey streams — `RUNSHEET_EVENTS_PROVIDER=valkey` with
  `RUNSHEET_VALKEY_URL`. See the Environment section above and the repo-root
  `.env.example`.

Build both with `pnpm --filter @runsheet/api build` and
`pnpm --filter @runsheet/worker build`; each emits a self-contained
`dist/run.js` started with `node --enable-source-maps dist/run.js`.

CI boots both processes and probes their health endpoints (the `production-smoke`
job in `.github/workflows/ci.yml`).

## Rollout

Run two processes in every deployed environment:

```sh
pnpm --filter @runsheet/api start
pnpm --filter @runsheet/worker start
```

Local development uses the matching dev commands:

```sh
pnpm dev:api
pnpm --filter @runsheet/worker dev
```

During a mixed-version rolling deploy, do not let an old API process with
in-process polling loops overlap a new worker process for the same database.
That creates duplicate worker startup risk. Disable the old API loops first
with `MAIL_WORKER_INPROCESS=false`,
`BILLING_OUTBOX_WORKER_INPROCESS=false`, and
`BILLING_OVER_LIMIT_RECONCILIATION_WORKER_INPROCESS=false`, then start the new
worker process. After all API processes are on this migration, the owner map is:

- API: HTTP, GraphQL, outbox producers, and the `@runsheet/pubsub`
  publisher.
- Worker: email/billing outbox handlers, the outbox backstop pollers, over-limit
  reconciliation, and the `@runsheet/pubsub` Valkey stream consumer. The
  domain-event relay code is removed.

`POST /internal/email/tick` has been removed. `GET /internal/email/health`
remains in the API behind `HMAC_INTERNAL_SECRET`.

### Valkey streams and consumer groups

Messaging runs on the Valkey instance on the VM ([ADR 0015](../../infra/adr/0015-valkey-messaging.md)).
Streams are keyed per channel (e.g. `email`, `workspace-events`) and the worker
reads each with a consumer group via `XREADGROUP`; both the stream and the group
are created on demand, so there is **no external topic/subscription provisioning**.
The worker `XACK`s on success and reclaims stale-pending entries with `XAUTOCLAIM`;
the DB outbox + backstop poller are the durability net for anything a stream missed.

### Worker health checks

The worker runs a small HTTP health server (off by default only when
`WORKER_HEALTH_ENABLED=false`):

- `GET /health` — liveness. Returns `200` with the configured-runtime map as
  long as the process is up. Use it for container/process liveness probes.
- `GET /ready` — readiness. Returns `200` when a `SELECT 1` against the pool
  succeeds, `503` otherwise. Use it to gate rolling deploys.

The server starts before the worker runtimes and stops during shutdown, so a
SIGTERM received mid-startup still tears down cleanly (handlers are installed
before any runtime starts, and the startup sequence stops launching new
runtimes once shutdown begins).

### Operator scripts

The worker exposes a one-shot CLI for running over-limit reconciliation
outside the polling loop (useful for backfills after a plan-limit change):

```sh
pnpm --filter @runsheet/worker reconcile-over-limit
```

It loads the repo-root `.env` (via `@runsheet/config`), runs
`runOverLimitReconciliationOnce`, and exits.

## Future TODOs

- Further reliability hardening: add a transactional integration-event outbox +
  dispatcher or DB CDC → Pub/Sub (see `docs/pubsub-migration.md` → Future
  reliability options).
- Publish triggers from the `backfill-billing-summary` operator script (it
  creates billing action rows but does not trigger them — manual review).
- Decide whether over-limit reconciliation should also become event-driven (it
  remains a scheduled loop with no event source).
