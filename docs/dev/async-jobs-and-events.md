# Async Messaging and Domain Events

This document describes the async foundation shared by the API and worker.

> **Processing is Pub/Sub push only.** The worker runtime no longer starts the
> email outbox, billing action outbox, or domain-event relay polling loops —
> outbox rows are processed exclusively via `@runsheet/pubsub` push triggers,
> with **no poller fallback**. See
> [`docs/pubsub-migration.md`](../pubsub-migration.md) for the current model, the
> accepted publish-failure tradeoff, and manual recovery. Some sections below
> still describe the relay/poller internals; those components remain in the
> packages but are **not started** by the worker runtime.

## Ownership

- `apps/api` is a producer. It owns HTTP and GraphQL request handling, writes
  business data through `@runsheet/database`, publishes transactional domain
  events through `@runsheet/events`, publishes messages through
  `@runsheet/pubsub`, and inserts existing outbox rows. It does not start
  polling/background worker loops.
- `apps/worker` is a consumer. Its only automatic trigger is `@runsheet/pubsub`
  push delivery: it processes a single `email_outbox` / `billing_action_outbox`
  row by id when `email.send.requested.v1` / `billing.action.requested.v1`
  arrives. It also runs over-limit reconciliation (a scheduled recompute with no
  event source). It no longer drains the outboxes on a loop nor runs the
  `domain_events` relay; that code remains in the packages but is not started.
- `@runsheet/database` owns Drizzle schema, persisted enums, repositories, the
  database provider, DB types, migrations, and Drizzle config.
- `@runsheet/pubsub` is the provider-agnostic messaging package: typed topic
  contracts, the message envelope, the publisher interface, the GCP Pub/Sub
  provider, and an in-memory test provider. `@google-cloud/pubsub` is used only
  inside this package.
- `@runsheet/email` owns email rendering/provider code plus the email outbox
  worker runtime and outbox body helpers.
- `@runsheet/billing` owns Stripe client code, billing action constants, sync
  billing summary helpers, billing action outbox runtime, and over-limit
  recompute/reconciliation runtime.
- `@runsheet/events` owns domain event kinds, Zod discriminated-union schemas
  for payloads and persisted rows, public event types, and
  `publishDomainEvent(tx, event)`.

`apps/worker` must not import `apps/api`. Packages must not import apps and must
not use app-local `@/` aliases.

## When To Use What

Use `publishDomainEvent(tx, event)` when follow-up work must be recorded
atomically with the business transaction. The helper requires the transaction
context type and validates the event with the `kind` discriminated Zod schema
before inserting into `domain_events`. The relay fans it out to local
subscribers after commit.

Use a `@runsheet/pubsub` message when work can happen after commit and needs
broker-backed delivery, retries, or fan-out to a separate consumer. Producers
call `publisher.publish(topicKey, payload, options)`; the worker receives GCP
Pub/Sub push deliveries and dispatches them to the typed handlers under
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

Do not add Redis or another async infrastructure. Use `@runsheet/pubsub` for
messaging; the provider SDK (`@google-cloud/pubsub`) lives only inside that
package.

## Domain Event Relay

Each relay tick runs three phases. First, a short transaction claims a batch of
unpublished rows with `FOR UPDATE SKIP LOCKED` and stamps a lease
(`locked_at`, `locked_by`) on each. Second, dispatch and parse happen outside
any transaction, so subscriber latency never holds row locks. Third, each row
is settled in its own statement — `markPublished` on success, `markFailed` on
error — and both settles only apply when the relay still owns the lease
(`locked_by` matches).

A claim only considers rows where `published_at IS NULL`,
`dead_lettered_at IS NULL`, `attempts < maxAttempts`, and the lease is free
(`locked_at IS NULL` or older than `DOMAIN_EVENTS_RELAY_LEASE_MS`). A crashed
relay's in-flight rows therefore become claimable again once the lease expires,
and multiple relay instances can run safely.

### Subscriber contract

Subscribers run outside the claim transaction but MUST still be idempotent: a
failed row is re-dispatched on a later tick, and a row can be redelivered if a
relay crashes after dispatch but before settle. Slow or external work should
publish a `@runsheet/pubsub` message and return immediately. Treat the relay as
a fan-out signal, not a place to host business logic.

### Persisted-row schema policy

Persisted-row schemas in `@runsheet/events` are `.passthrough()`, while
producer/input schemas are `.strict()`. A producer that adds a new optional
payload field can roll out before the worker without poisoning the relay; the
worker logs unknown keys at debug level. Removing or renaming a required field
is still a breaking schema change.

### Recovery and dead-letter

`markPublished` clears `lastError` and the lease. `markFailed` increments
`attempts`, stores `lastError`, clears the lease, and sets `dead_lettered_at`
once `attempts` reaches `maxAttempts`. Dead-lettered rows are excluded from
claims and logged at error level on the failing tick.

Inspect dead-lettered rows with `repos.domainEvents.listDeadLettered()` or:

```sql
SELECT id, kind, attempts, last_error, dead_lettered_at
FROM domain_events
WHERE dead_lettered_at IS NOT NULL
ORDER BY dead_lettered_at DESC
LIMIT 50;
```

After shipping a fix, requeue a row with
`repos.domainEvents.requeueDeadLettered(id)` (resets `attempts` and clears
`dead_lettered_at`) or:

```sql
UPDATE domain_events
SET dead_lettered_at = NULL, attempts = 0, last_error = NULL,
    locked_at = NULL, locked_by = NULL
WHERE id = $1 AND dead_lettered_at IS NOT NULL;
```

## Messaging (`@runsheet/pubsub`)

`@runsheet/pubsub` is the provider-agnostic messaging layer (it replaces the
former pg-boss job queue). Topics are defined in `packages/pubsub/src/registry.ts`
as a stable, versioned name plus a Zod payload schema. The publisher validates
the payload, wraps it in a versioned envelope, and hands it to the configured
provider — GCP Pub/Sub in deployed environments, in-memory in dev/test.

The worker receives GCP Pub/Sub **push** deliveries on a small dedicated Fastify
server (separate from the health server) and dispatches each to the typed
handler in `apps/worker/src/handlers/` (one file per topic). Decode errors,
unknown topics, invalid payloads, and unhandled topics ack with `204` so GCP
stops retrying; a handler error propagates as a non-2xx response so GCP
redelivers.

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
`claimById` reclaims the stale lock by id. **There is no poller fallback:** a post-commit publish
failure leaves a committed row that is not processed automatically and needs
manual recovery (logged with `event: "pubsub.publish_failed"`,
`manualRecoveryRequired: true`). Stateful handlers receive their DB/provider deps
via `createPubSubHandlers(deps)` in `apps/worker/src/server.ts`. See
`docs/pubsub-migration.md` for the current model and the publish-failure tradeoff.

## Environment

API:

- `PUBSUB_PROVIDER` defaults to `in-memory`, which makes publishing a safe no-op
  in dev/test. Set `gcp` to publish to GCP Pub/Sub; `GCP_PROJECT_ID` (or
  `GOOGLE_CLOUD_PROJECT`) is then required.
- API still needs the email enqueue/health values it reads at request time:
  `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME`, `MAIL_REPLY_TO`,
  `MAIL_RECIPIENT_HASH_SECRET`, `MAIL_INTERNAL_HMAC_SECRET`,
  `MAIL_PUBLIC_API_ORIGIN`, `MAIL_OUTBOX_BODY_ENCRYPTION_KEY`,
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
- `PUBSUB_GCP_PUSH_ENABLED` (default `false`), `PUBSUB_GCP_PUSH_PATH` (default
  `/internal/pubsub/gcp`), `PUBSUB_GCP_PUSH_PORT` (default `3100`),
  `PUBSUB_GCP_PUSH_HOST` (default `0.0.0.0`), and `PUBSUB_GCP_PUSH_TOKEN`
  (shared secret; required in production) configure the GCP Pub/Sub push
  consumer.
- `EMAIL_WORKER_ENABLED` gates email push-handler provider validation and
  defaults to `true` in development/production and `false` in tests.
- `MAIL_PROVIDER`, `RESEND_API_KEY`, and
  `MAIL_OUTBOX_BODY_ENCRYPTION_KEY` are used by the email push handler. Production
  requires a non-capture provider, a provider credential, and a body encryption
  key when `EMAIL_WORKER_ENABLED=true`. `MAIL_OUTBOX_BODY_ENCRYPTION_KEY` is set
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
key invariant: a deployment that runs only the API is incomplete — Pub/Sub push
handling for email/billing outbox rows and over-limit reconciliation live in the
worker.

Two process types:

| Process | Start command | Inbound | Health |
| --- | --- | --- | --- |
| `api` (web) | `pnpm --filter @runsheet/api start` | HTTP `PORT` (default 3000) | `GET /readiness` |
| `worker` (background) | `pnpm --filter @runsheet/worker start` | none by default; HTTP for probes, and the GCP Pub/Sub push port when `PUBSUB_GCP_PUSH_ENABLED=true` | `GET /health` (liveness), `GET /ready` (readiness) on `WORKER_HEALTH_PORT` (default 3001) |

Per-process required env:

- Both: `DATABASE_URL`.
- `api`: `TOKEN_SECRET`, `EMAIL_CHANGE_CANCEL_TOKEN_SECRET`, `DASHBOARD_ORIGIN`,
  the `MAIL_*` enqueue/health values, the S3 values, the Stripe
  request-time/webhook values (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
  `STRIPE_PRICE_*`), and — to publish to GCP Pub/Sub — `PUBSUB_PROVIDER=gcp`
  with `GCP_PROJECT_ID`.
- `worker`: `MAIL_PROVIDER` + `RESEND_API_KEY` + `MAIL_OUTBOX_BODY_ENCRYPTION_KEY`
  (matching the API), `STRIPE_SECRET_KEY`, the worker feature flags, and — to
  consume GCP Pub/Sub push — `PUBSUB_GCP_PUSH_ENABLED=true` with
  `PUBSUB_GCP_PUSH_TOKEN` and public HTTPS ingress to the push port. See the
  Environment section above and the repo-root `.env.example`.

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

- API: HTTP, GraphQL, domain event/outbox producers, and the `@runsheet/pubsub`
  publisher.
- Worker: email/billing outbox push handlers, over-limit reconciliation worker,
  and the `@runsheet/pubsub` GCP push consumer. The domain-event relay is not
  started.

`POST /internal/email/tick` has been removed. `GET /internal/email/health`
remains in the API behind `MAIL_INTERNAL_HMAC_SECRET`.

### GCP Pub/Sub topics and subscriptions

GCP topic names are the bare envelope topic names (e.g.
`workspace.member.invited.v1`) and are identical in every GCP project (dev and
prod are separate projects, so there is no environment prefix). Provision the
topics under those exact names, create a push subscription per topic pointing at
the worker's HTTPS push URL (`PUBSUB_GCP_PUSH_HOST` + `PUBSUB_GCP_PUSH_PATH`)
authenticated with `PUBSUB_GCP_PUSH_TOKEN` (or an OIDC service-account token),
and configure a dead-letter topic with a max delivery-attempt count.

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

- Reliability without manual recovery: add a transactional integration-event
  outbox + dispatcher, DB CDC → Pub/Sub, or a small reconciler that re-triggers
  stale unprocessed rows (see `docs/pubsub-migration.md` → Future reliability
  options).
- Publish triggers from the `backfill-billing-summary` operator script (it
  creates billing action rows but does not trigger them — manual review).
- Add a domain-event → Pub/Sub bridge once a domain-event producer ships
  (`report.ready` is a candidate); the relay currently has no producers and is
  not started.
- Decide whether over-limit reconciliation should also become event-driven (it
  remains a scheduled loop with no event source).
