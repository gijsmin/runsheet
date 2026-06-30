# Async messaging: Valkey Streams with an outbox durability backstop

How the monorepo's async/background work runs: **a Valkey stream trigger is the
primary, sub-second path, backed by a low-frequency outbox durability backstop**
that recovers committed rows a swallowed publish stranded. For the architecture reference see
[`docs/dev/async-jobs-and-events.md`](dev/async-jobs-and-events.md); for the
package contract see [`packages/pubsub/README.md`](../packages/pubsub/README.md).

## Current model

- **A Valkey stream trigger is the primary path.** A `@runsheet/pubsub` message on
  a Valkey stream, consumed by the worker (`XREADGROUP`), drains each committed
  outbox row in sub-second time.
- **A low-frequency durability backstop reconciles stranded rows.** The worker
  also runs the email/billing outbox pollers at a coarse interval
  (`EMAIL_OUTBOX_BACKSTOP_ENABLED` / `BILLING_OUTBOX_BACKSTOP_ENABLED`, on by
  default outside tests). They claim with `FOR UPDATE SKIP LOCKED` and settle
  idempotently, so they only pick up rows push missed (publish failed, or a crash
  between commit and publish) and never double-deliver. The **domain-event relay
  stays not started** (zero producers/consumers; decommissioned — see below).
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
  unexpected error before the row is settled leaves the stream entry pending for redelivery.

## Durability: publish is not atomic with the commit

Outbox row creation and the post-commit Pub/Sub publish are **not** atomic, so a
publish failure (or a crash between commit and publish) leaves a committed outbox
row the push path never receives. The **durability backstop** recovers these
automatically: the committed row stays `queued` / `pending`, and the next backstop
sweep claims and dispatches it.

- The post-commit publish is best-effort: the producer helpers catch the failure
  and log `event: "pubsub.publish_failed"` with `manualRecoveryRequired: true`,
  the `topic`, `outboxId`, `workspaceId` (when present), `correlationId`, and
  `actorId`. The field name is retained as an **alerting signal** (and stuck rows
  also surface on the worker `/outbox` health endpoint); recovery itself is now
  automatic via the backstop. No schema column was added.
- The business action still succeeds (the durable row exists); the async follow-up
  is delivered by push, or — if push missed it — by the backstop within one poll
  interval. We do **not** rethrow after commit.
- A worker with **both** the Valkey stream consumer and the durability backstops
  disabled processes **no** outbox rows.

### Manual recovery (backstop disabled, or forcing an immediate replay)

The backstop normally drains stranded rows automatically; the steps below are for
operators running with the backstop disabled, or forcing a replay before the next
sweep.

1. Find the committed-but-untriggered row from the `pubsub.publish_failed` log
   (`outboxId` / `workspaceId`) or by querying the outbox table for due,
   unprocessed rows (`email_outbox.status = 'queued'`,
   `billing_action_outbox.status IN ('pending','failed')`).
2. Re-publish the trigger (replay the Stripe event, re-run the producing action,
   or publish `email.send.requested.v1` / `billing.action.requested.v1` with the
   `outboxId` directly), or run the package-level processor against that id.
3. The single-row processors (`processEmailOutboxRowById`,
   `processBillingOutboxRowById`) remain available for a one-shot operator drain by
   id. The package poller constructors (`createEmailWorker`,
   `createBillingActionOutboxWorker`) are what the worker runs as the durability
   backstop.

Use placeholders only in runbooks, tickets, and chat. Do not paste recipient
addresses, rendered email bodies, Stripe payloads, secrets, bearer tokens, or
the Valkey URL / credentials.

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

Rows that are still within a `processing` lease wait until the lease expires
before redelivery. The by-id processors reclaim stale processing rows after the
configured lease and no-op when a row is already settled.

#### Re-publish an email trigger

Run from a secure operator shell with the Valkey URL for the target environment
(e.g. over an SSH tunnel to the VM). `WORKSPACE_ID` is optional for account-level emails.

```sh
VALKEY_URL="<redis://…>" \
OUTBOX_ID="<email_outbox.id>" \
WORKSPACE_ID="<optional-workspace-id>" \
pnpm --filter @runsheet/api exec tsx --eval '
import { createPublisher } from "@runsheet/pubsub";

const url = process.env.VALKEY_URL;
const outboxId = process.env.OUTBOX_ID;
const workspaceId = process.env.WORKSPACE_ID || undefined;

if (!url || !outboxId) {
  throw new Error("VALKEY_URL and OUTBOX_ID are required");
}

const publisher = createPublisher({ provider: "valkey", valkey: { url } });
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
VALKEY_URL="<redis://…>" \
OUTBOX_ID="<billing_action_outbox.id>" \
WORKSPACE_ID="<workspace-id>" \
pnpm --filter @runsheet/api exec tsx --eval '
import { createPublisher } from "@runsheet/pubsub";

const url = process.env.VALKEY_URL;
const outboxId = process.env.OUTBOX_ID;
const workspaceId = process.env.WORKSPACE_ID;

if (!url || !outboxId || !workspaceId) {
  throw new Error("VALKEY_URL, OUTBOX_ID, and WORKSPACE_ID are required");
}

const publisher = createPublisher({ provider: "valkey", valkey: { url } });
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
`billingActionRequested` trigger per row. Keep the worker stream consumer enabled
and watch `pubsub.handled` logs for the matching `outboxId` values.

## Future reliability options

The low-frequency **durability backstop** (WP-01) now provides at-least-once
recovery without manual intervention. Further hardening, in rough order of effort:

- **Transactional integration-event outbox + dispatcher** — write an
  integration-event row in the same tx and have a dispatcher publish it,
  decoupling publish success from the request.
- **Database CDC → Pub/Sub** — stream outbox inserts to Pub/Sub via change data
  capture, so no in-process publish is on the request path.

## Inventory

| Flow | Producer (publishes after commit) | Consumer | Payload | Durability | Idempotency | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Account/auth/workspace email | register, request/confirm-email-change, request/reset-password, change-password, request-email-verification, Google link ×3 / unlink, invite-member, deactivate-workspace → `publishEmailSendRequested` | worker `emailSendRequested` → `processEmailOutboxRowById` | `{ outboxId, workspaceId? }` | `email_outbox` | `claimById` (`queued` or stale `processing` + lease-gated settle) | **stream + backstop (wired)** |
| Billing email (started / payment succeeded / payment failed / canceled / reactivated) | Stripe webhook handlers (collected → published after the webhook tx commits) + cancel/reactivate mutations (publish after commit) | worker `emailSendRequested` | `{ outboxId, workspaceId }` | `email_outbox` | same | **stream + backstop (wired)** |
| Billing action: cancel subscription at period end | `deactivate-workspace` → `publishBillingActionRequested` | worker `billingActionRequested` → `processBillingOutboxRowById` | `{ workspaceId, outboxId }` | `billing_action_outbox` | `claimById` (`pending` / `failed` or stale `processing`) + lease-gated settle; existing backoff/exhaust unchanged | **stream + backstop (wired)** |
| Billing action: sync billing summary | Stripe webhook handlers (collected → published after commit) | worker `billingActionRequested` | `{ workspaceId, outboxId }` | `billing_action_outbox` | same | **stream + backstop (wired)** |
| `workspace.member.invited.v1` | `invite-workspace-member` (additive signal) | worker `workspaceMemberInvited` (log-only) | `{ workspaceId, invitationId }` | non-durable | side-effect-free | already-migrated |
| Domain events (`domain_events`) | none (`publishDomainEvent` has no caller) | relay **not started** | per-kind | `domain_events` | relay lease | **decommissioned (no producers; physical removal is a WP-21 follow-up)** |
| Over-limit reconciliation | n/a (scheduled recompute, no event source) | worker loop (`setInterval`) | n/a | DB | idempotent recompute | **still a scheduled loop — see below** |
| Legacy `@runsheet/jobs` / `pg-boss` | — | — | — | — | — | removed (no active refs) |

## Worker runtime pollers (WP-01 update)

- **Email outbox backstop** (`startEmailOutboxBackstopWorker` → `createEmailWorker`
  tick loop) — **re-activated** as a low-frequency durability backstop, gated by
  `EMAIL_OUTBOX_BACKSTOP_ENABLED` (on by default outside tests, requires the email
  push runtime/secrets).
- **Billing action outbox backstop** (`startBillingOutboxBackstopWorker` →
  `createBillingActionOutboxWorker`) — **re-activated** likewise, gated by
  `BILLING_OUTBOX_BACKSTOP_ENABLED` (the Valkey stream consumer is the primary path).
- **Domain-event relay** (`createDomainEventRelay`) — **stays not started and is
  decommissioned** (WP-01 decision): it relays `domain_events`, a table with zero
  producers/consumers, and is unrelated to the two outbox tables, so it cannot
  serve as the outbox backstop. Physical removal of the relay code + a migration to
  drop `domain_events` is a WP-21 follow-up; `boundaries.test.ts` keeps the relay
  banned from the runtime meanwhile.
- Config: the backstop poll cadence is `EMAIL_OUTBOX_BACKSTOP_POLL_INTERVAL_MS` /
  `BILLING_OUTBOX_BACKSTOP_POLL_INTERVAL_MS` (default 60s); the billing push
  handler + backstop read `BILLING_OUTBOX_WORKER_LEASE_SECONDS` / `_MAX_ATTEMPTS`
  so redelivery can reclaim stale `processing` rows. The `relay` config slice +
  `DOMAIN_EVENTS_RELAY_*` env vars stay removed.

## Intentionally NOT changed / flagged for review

- **Over-limit reconciliation** stays a scheduled `setInterval` loop in the
  worker. It is an entitlement recompute with **no event source**, separate from
  the outbox surface and its durability backstop.
- **`backfill-billing-summary` script** creates `billing_action_outbox` rows
  manually. As a one-shot operator script it does not publish push triggers; the
  durability backstop will dispatch the created rows on its next sweep, or an
  operator can publish triggers / run the processor for an immediate drain.
- **`attendee.invite.requested.v1` / `invitation.pdf.generate-requested.v1`** stay
  as contracts with no producer.
- **Domain-event → Pub/Sub bridge** remains a future candidate: `report.ready`
  exists as a kind but has no producer, so wiring a bridge would be dead behavior.
