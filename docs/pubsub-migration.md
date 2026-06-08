# Async messaging: event-driven Pub/Sub (no polling)

How the monorepo's async/background work runs after moving to **push/event-driven
processing only**. For the architecture reference see
[`docs/dev/async-jobs-and-events.md`](dev/async-jobs-and-events.md); for the
package contract see [`packages/pubsub/README.md`](../packages/pubsub/README.md).

## Current model

- **Processing is Pub/Sub push only.** The worker runtime starts **no** recurring
  polling/ticking loop for the email outbox, the billing action outbox, or the
  domain-event relay. The only automatic runtime trigger is a GCP Pub/Sub **push**
  delivery to the worker's push consumer.
- **The outbox tables stay** (`email_outbox`, `billing_action_outbox`) — but as
  durability of intent, idempotency keys, row state, and an audit/debugging +
  manual-recovery surface, **not** as a scheduled work queue.
- **Producers publish a trigger after commit.** Every code path that writes an
  outbox row publishes a minimal `{ outboxId, workspaceId? }` trigger
  (`email.send.requested.v1` / `billing.action.requested.v1`) *after* the
  business transaction commits.
- **Worker handlers load + process by id, idempotently.** They claim the row
  (`claimById`), run the existing send/dispatch logic, ack once the row is
  settled, and no-op when the row is already sent/processed/missing/not due. If
  a previous attempt left the row `processing`, redelivery returns non-2xx until
  the lease expires; then `claimById` reclaims the stale lock by id. An
  unexpected error before the row is settled propagates so Pub/Sub redelivers.

## Known limitation (accepted tradeoff)

**Outbox row creation and the Pub/Sub publish are NOT atomic. Without a poller or
dispatcher, a publish failure leaves a committed outbox row that is never
processed automatically — recovery is manual.**

- The post-commit publish is best-effort: the producer helpers catch the failure
  and log `event: "pubsub.publish_failed"` with `manualRecoveryRequired: true`,
  the `topic`, `outboxId`, `workspaceId` (when present), `correlationId`, and
  `actorId`. **Logs/metrics are the source of detection** — no schema column was
  added (no migration).
- The business action still succeeds (the durable row exists); only the async
  follow-up is missing. We do **not** rethrow after commit, because no flow
  currently models "business data committed but async trigger failed".
- A worker deployed **without** the push consumer enabled (`PUBSUB_GCP_PUSH_ENABLED`)
  processes **no** outbox rows; the worker logs a warning at startup in production.

### Manual recovery

1. Find the committed-but-untriggered row from the `pubsub.publish_failed` log
   (`outboxId` / `workspaceId`) or by querying the outbox table for due,
   unprocessed rows (`email_outbox.status = 'queued'`,
   `billing_action_outbox.status IN ('pending','failed')`).
2. Re-publish the trigger (replay the Stripe event, re-run the producing action,
   or publish `email.send.requested.v1` / `billing.action.requested.v1` with the
   `outboxId` directly), or run the package-level processor against that id.
3. The package poller constructors (`createEmailWorker`,
   `createBillingActionOutboxWorker`) and single-row processors
   (`processEmailOutboxRowById`, `processBillingOutboxRowById`) remain available
   for a one-shot operator drain if needed — they are simply **not started by the
   worker runtime**.

Use placeholders only in runbooks, tickets, and chat. Do not paste recipient
addresses, rendered email bodies, Stripe payloads, secrets, bearer tokens, or
real Pub/Sub push tokens.

#### Find rows to recover

Prefer the structured `pubsub.publish_failed` log because it includes the exact
`topic`, `outboxId`, and optional `workspaceId`. If logs are unavailable, inspect
only scheduling/status columns.

Email:

```sql
select id, status, attempts, max_attempts, next_attempt_at, locked_at, created_at
from email_outbox
where status in ('queued', 'processing')
  and sent_at is null
order by next_attempt_at asc, created_at asc
limit 50;
```

Billing action:

```sql
select id, workspace_id, action_type, status, attempts, next_retry_at, locked_at, created_at
from billing_action_outbox
where status in ('pending', 'failed', 'processing')
  and processed_at is null
order by next_retry_at asc, created_at asc
limit 50;
```

Rows that are still within a `processing` lease may need Pub/Sub redelivery to
wait until the lease expires. The by-id processors reclaim stale processing rows
after the configured lease and no-op when a row is already settled.

#### Re-publish an email trigger

Run from a secure operator shell with GCP credentials for the target project.
`WORKSPACE_ID` is optional for account-level emails.

```sh
PROJECT_ID="<gcp-project-id>" \
OUTBOX_ID="<email_outbox.id>" \
WORKSPACE_ID="<optional-workspace-id>" \
pnpm --filter @runsheet/api exec tsx --eval '
import { createPublisher } from "@runsheet/pubsub";

const projectId = process.env.PROJECT_ID;
const outboxId = process.env.OUTBOX_ID;
const workspaceId = process.env.WORKSPACE_ID || undefined;

if (!projectId || !outboxId) {
  throw new Error("PROJECT_ID and OUTBOX_ID are required");
}

const publisher = createPublisher({ provider: "gcp", gcp: { projectId } });
await publisher.publish(
  "emailSendRequested",
  workspaceId ? { outboxId, workspaceId } : { outboxId },
  {
    idempotencyKey: `manual-email-${outboxId}`,
    workspaceId,
  },
);
'
```

This publishes an `email.send.requested.v1` envelope to the `email` channel.

#### Re-publish a billing action trigger

Billing action triggers require `workspaceId`.

```sh
PROJECT_ID="<gcp-project-id>" \
OUTBOX_ID="<billing_action_outbox.id>" \
WORKSPACE_ID="<workspace-id>" \
pnpm --filter @runsheet/api exec tsx --eval '
import { createPublisher } from "@runsheet/pubsub";

const projectId = process.env.PROJECT_ID;
const outboxId = process.env.OUTBOX_ID;
const workspaceId = process.env.WORKSPACE_ID;

if (!projectId || !outboxId || !workspaceId) {
  throw new Error("PROJECT_ID, OUTBOX_ID, and WORKSPACE_ID are required");
}

const publisher = createPublisher({ provider: "gcp", gcp: { projectId } });
await publisher.publish(
  "billingActionRequested",
  { workspaceId, outboxId },
  {
    idempotencyKey: `manual-billing-${outboxId}`,
    workspaceId,
  },
);
'
```

This publishes a `billing.action.requested.v1` envelope to the
`workspace-events` channel.

#### Backfill scripts

`pnpm --filter @runsheet/api billing:backfill-summary` creates
`billing_action_outbox` rows but does not publish push triggers. After running a
backfill, use the billing query above to collect created rows and publish one
`billingActionRequested` trigger per row. Keep the worker push consumer enabled
and watch `pubsub.handled` logs for the matching `outboxId` values.

## Future reliability options

If at-least-once *without* manual recovery becomes a requirement, in rough order
of effort:

- **Transactional integration-event outbox + dispatcher** — write an
  integration-event row in the same tx and have a dispatcher publish it,
  decoupling publish success from the request.
- **Database CDC → Pub/Sub** — stream outbox inserts to Pub/Sub via change data
  capture, so no in-process publish is on the request path.
- **Reintroduce a small reconciler/poller** — a low-frequency sweep that
  re-triggers stale unprocessed rows (the deliberate inverse of this change).

## Inventory

| Flow | Producer (publishes after commit) | Consumer | Payload | Durability | Idempotency | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Account/auth/workspace email | register, request/confirm-email-change, request/reset-password, change-password, request-email-verification, Google link ×3 / unlink, invite-member, deactivate-workspace → `publishEmailSendRequested` | worker `emailSendRequested` → `processEmailOutboxRowById` | `{ outboxId, workspaceId? }` | `email_outbox` | `claimById` (`queued` or stale `processing` + lease-gated settle) | **push-only (wired)** |
| Billing email (started / payment succeeded / payment failed / canceled / reactivated) | Stripe webhook handlers (collected → published after the webhook tx commits) + cancel/reactivate mutations (publish after commit) | worker `emailSendRequested` | `{ outboxId, workspaceId }` | `email_outbox` | same | **push-only (wired)** |
| Billing action: cancel subscription at period end | `deactivate-workspace` → `publishBillingActionRequested` | worker `billingActionRequested` → `processBillingOutboxRowById` | `{ workspaceId, outboxId }` | `billing_action_outbox` | `claimById` (`pending` / `failed` or stale `processing`) + lease-gated settle; existing backoff/exhaust unchanged | **push-only (wired)** |
| Billing action: sync billing summary | Stripe webhook handlers (collected → published after commit) | worker `billingActionRequested` | `{ workspaceId, outboxId }` | `billing_action_outbox` | same | **push-only (wired)** |
| `workspace.member.invited.v1` | `invite-workspace-member` (additive signal) | worker `workspaceMemberInvited` (log-only) | `{ workspaceId, invitationId }` | non-durable | side-effect-free | already-migrated |
| Domain events (`domain_events`) | none (`publishDomainEvent` has no caller) | relay **not started** | per-kind | `domain_events` | relay lease | **inactive (no producers; not started)** |
| Over-limit reconciliation | n/a (scheduled recompute, no event source) | worker loop (`setInterval`) | n/a | DB | idempotent recompute | **still a scheduled loop — see below** |
| Legacy `@runsheet/jobs` / `pg-boss` | — | — | — | — | — | removed (no active refs) |

## Pollers/loops removed from the worker runtime

- **Email outbox poller** (`startEmailWorker` / `createEmailWorker` tick loop) — removed from startup.
- **Billing action outbox poller** (`startBillingOutboxWorker` / `createBillingActionOutboxWorker` tick loop) — removed from startup.
- **Domain-event relay** (`createDomainEventRelay`) — not started; the relay
  code remains for future use (there are no producers today).
- Removed dead worker config: the `relay` config slice + `DOMAIN_EVENTS_RELAY_*`
  env vars, and the billing-outbox poll-interval/batch-size env vars. The
  billing push handler still reads `BILLING_OUTBOX_WORKER_LEASE_SECONDS` so
  redelivery can reclaim stale `processing` rows. The email worker config is
  still built because the push handler reuses its send/settle config (encryption
  key, backoff, retention, and lease); poll-interval/concurrency settings are
  package defaults only and are not surfaced in `.env.example`.

## Intentionally NOT changed / flagged for review

- **Over-limit reconciliation** stays a scheduled `setInterval` loop in the
  worker. It is an entitlement recompute with **no event source**, so it was not
  in the "remove outbox/relay polling" scope. Flagged here for an explicit
  decision if a fully push-only worker is desired.
- **`backfill-billing-summary` script** creates `billing_action_outbox` rows
  manually. As a one-shot operator script it does not publish triggers; with no
  poller, an operator must publish triggers or run the processor after a backfill.
  **Manual-review item.**
- **`attendee.invite.requested.v1` / `invitation.pdf.generate-requested.v1`** stay
  as contracts with no producer.
- **Domain-event → Pub/Sub bridge** remains a future candidate: `report.ready`
  exists as a kind but has no producer, so wiring a bridge would be dead behavior.
