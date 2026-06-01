# 23. Backend `billing_action_outbox` worker

## Goal

Implement the `billing_action_outbox` worker that drains pending /
failed rows and performs the corresponding Stripe API calls
post-commit. The table itself is created in task 02; producers
(currently `deactivateWorkspace` in task 10) write rows in the
same DB transaction as the state change so the workspace state
commits even if Stripe is unreachable.

The outbox is **only** for non-webhook, non-interactive,
post-commit Stripe calls. Interactive user-triggered mutations
(`changeWorkspaceSubscriptionPlan`, `cancelWorkspaceSubscription`,
`reactivateWorkspaceSubscription`) call Stripe synchronously
inside the resolver and never use the outbox.

## Dependencies

- Task 02 (schema migration that creates the
  `billing_action_outbox` table).
- Task 05 (Stripe SDK installed; shared Stripe client).

## Scope

### Action types

The MVP outbox handles one action:

| `action_type` | Payload | Handler | Producer |
| --- | --- | --- | --- |
| `cancel_subscription_at_period_end` | `{}` (subscription id read from the row's `stripe_subscription_id` column) | `stripe.subscriptions.update(subId, { cancel_at_period_end: true })` | `deactivateWorkspace` (task 10) |

Additional action types may be added in the future (background
cleanup after scheduled-change phase boundaries, retrying a
schedule-release on cancellation, etc.). The worker is designed
to be extensible: each action type maps to a handler module.

### Worker behavior

The worker runs as a background process in `apps/worker`. The
scheduling primitive lives in
`packages/billing/src/outbox/worker.ts` and is started by
`apps/worker/src/billing/start.ts` (setInterval-based poller):

1. Open a short DB claim transaction.
2. Select up to N rows where
   `status IN ('pending','failed')` AND `next_retry_at <= now()`,
   ordered by `next_retry_at ASC`, with
   `FOR UPDATE SKIP LOCKED` so concurrent workers do not double-
   process.
3. For each selected row, mark `status='processing'` (so the
   row is visibly in-flight), `locked_at=now()`, and
   `locked_by=<worker id>`. Commit the claim transaction.
4. Call the action-type handler outside any open DB transaction.
   Do not hold a DB transaction open while waiting on Stripe.
5. On handler success, open a short settle transaction and update row
   to `status='processed'`, `processed_at=now()`, `locked_at=NULL`,
   `locked_by=NULL`.
6. On handler failure, open a short settle transaction:
   - Increment `attempts`.
   - Compute `next_retry_at = now() + backoff(attempts)`.
   - Store `last_error_redacted` (no Stripe IDs, no PII; use the
     same redaction helper as the webhook handler).
   - Set `status='failed'`, `locked_at=NULL`, `locked_by=NULL`.
7. Reclaim stale `processing` rows older than the documented lease
   (default 10 minutes) before each drain pass: increment `attempts`,
   set `status='failed'`, compute `next_retry_at`, clear lock fields,
   and emit structured log `billing.outbox.reclaimed`.
8. After a documented exhaustion threshold (e.g.
   `attempts >= 6`), set `status='exhausted'`, emit structured log
   `billing.outbox.exhausted` with `workspace_id`, `action_type`,
   and the redacted error. Stop automatic retry until an operator
   resets the row to `failed` / `pending` after fixing the root cause
   or marks it `processed` after a manual Stripe action. The action
   remains visible in the table for manual inspection.

### Backoff schedule

Suggested exponential schedule (implementation may tune):

| Attempt | Backoff before next retry |
| --- | --- |
| 1 | 30 seconds |
| 2 | 2 minutes |
| 3 | 10 minutes |
| 4 | 1 hour |
| 5 | 6 hours |
| 6 | 24 hours (capped) |

After attempt 6, automatic retry stops.

### Operational notes

The implemented worker claims due `pending` / `failed` rows with
`FOR UPDATE SKIP LOCKED`, marks them `processing`, performs Stripe
network work outside the claim transaction, then settles each row in a
short transaction. The MVP handler set is intentionally narrow:
`cancel_subscription_at_period_end` only. The worker does not send
emails and does not write activity rows.

Backoff is fixed at 30 seconds, 2 minutes, 10 minutes, 1 hour, 6
hours, and 24 hours. Attempt 6 marks the row `exhausted`, emits the
structured log `billing.outbox.exhausted`, and stops automatic retry.
Stale `processing` rows beyond the lease are reclaimed, have attempts
incremented, and emit `billing.outbox.reclaimed`.

Operator recovery for an exhausted row:

1. Inspect `billing_action_outbox` by `id`, `workspace_id`,
   `action_type`, `status`, `attempts`, `last_error_redacted`, and
   timestamps.
2. Fix the Stripe/configuration issue outside the app, or perform the
   Stripe cancellation manually in the Stripe dashboard if that is the
   incident decision.
3. To retry automatically, reset the row to `pending` or `failed`, set
   `attempts=0`, clear `locked_at` / `locked_by`, and set
   `next_retry_at=now()`.
4. If the Stripe action was completed manually, mark the row
   `processed`, set `processed_at=now()`, clear lock fields, and record
   the operator note in the incident log.

No admin UI is required for this recovery path.

### Producer rules

- Producers write rows **inside** the DB transaction that
  produces the corresponding state change. This guarantees the
  state change commits atomically with the outbox enqueue.
- Producers must not call Stripe themselves; the outbox is the
  hand-off point.
- Producers populate `workspace_id`, `action_type`, optional
  `payload`, and (where applicable) `stripe_subscription_id`.
- See task 10 for the `deactivateWorkspace` producer.

### Worker entry point

Add a worker module at
`packages/billing/src/outbox/worker.ts` (moved from the original API-local
worker path by worker runtime migration)
that exposes:

- `runOutboxOnce(ctx)` — single drain pass. Returns the number of
  rows processed.
- `createBillingActionOutboxWorker(...).start()` (called from
  `apps/worker/src/billing/start.ts`) — long-running setInterval
  loop with a configurable interval (default 5 seconds). The
  worker is the only process that runs this loop;
  `apps/api` is producer-only.

Action handlers live in
`packages/billing/src/outbox/handlers/` with one file
per action type.

### Failure isolation

- A handler that throws must not crash the worker; catch and log
  per the failure path above.
- Stripe rate-limit errors should trigger a longer backoff
  (e.g. respect Stripe's `Retry-After` header if present).
- Network timeouts: treat as standard failure; the next retry
  re-attempts.

## Non-scope

- Webhook handling (task 07).
- Interactive plan-change mutations
  (`changeWorkspaceSubscriptionPlan` — task 22 — does **not** use
  the outbox).
- Producer wiring beyond `deactivateWorkspace` (task 10). Future
  producers extend the table by adding new `action_type` rows
  and handlers.
- A web UI to inspect the outbox; ops use SQL for now.

## Implementation Notes

- Pin Stripe SDK calls to the same version used in tasks 05 / 07
  / 22; avoid mixing versions.
- Reuse the redaction helper from the webhook handler so
  `last_error_redacted` matches conventions and never leaks
  Stripe IDs or PII.
- `FOR UPDATE SKIP LOCKED` ensures multiple workers can run
  concurrently without double-processing.
- Status transitions: `pending` → `processing` → `processed` (or
  `failed` / `exhausted`). On retry, `failed` → `processing` →
  `processed` / `failed` / `exhausted`. The `processing` state
  carries `locked_at` and `locked_by`; stale processing rows are
  reclaimable after the lease if the worker dies.
- Claim and settle transactions must be short. Stripe network calls
  happen outside DB transactions.
- The worker is idempotent at the action-handler level: calling
  `stripe.subscriptions.update(subId, { cancel_at_period_end: true })`
  twice is safe (Stripe returns the current state without
  re-applying).
- Make sure the worker can be paused for tests (expose a flag /
  env var to disable).

## Likely Files / Modules

- `packages/billing/src/outbox/worker.ts` (worker-runtime migration location)
- `packages/billing/src/outbox/handlers/cancel-subscription-at-period-end.ts`
  (worker-runtime migration location)
- `packages/billing/src/redact-stripe-error.ts`
- `apps/api/src/modules/billing/repos/billing-action-outbox.ts` (new — query helpers for the worker)

## Acceptance Criteria

- Worker drains rows where `status IN ('pending','failed')` and
  `next_retry_at <= now()`.
- Concurrent workers do not double-process (locked rows are
  skipped).
- On handler success, row is marked `processed` with
  `processed_at` set.
- On handler failure, row stays `failed` with `attempts`,
  `next_retry_at`, and `last_error_redacted` updated.
- Exponential backoff matches the documented schedule (or a
  documented variant).
- After exhaustion, row is marked `exhausted`, structured log
  emitted, and no further automatic retries occur.
- Stale `processing` rows are reclaimed after the worker lease and
  retried according to the backoff schedule.
- The `cancel_subscription_at_period_end` handler successfully
  calls
  `stripe.subscriptions.update(subId, { cancel_at_period_end: true })`
  in test mode.
- Producer rule documented and enforced by code review:
  interactive mutations do not enqueue outbox rows for the
  user-facing Stripe call; the outbox is for post-commit,
  non-interactive actions only.

## Test Expectations

- Worker unit tests:
  - Drain order (oldest `next_retry_at` first).
  - Success → `processed`.
  - Failure → backoff update + `failed`.
  - Exhaustion → `exhausted`, structured log, no further retries.
  - Stale processing row → reclaimed, attempts incremented, lock
    cleared.
  - Concurrent run does not double-process (lock test).
- Producer integration test (in task 10's test plan): inserting
  a `deactivateWorkspace` producer row triggers exactly one
  Stripe call from the worker.
- Idempotency test: re-running the worker on a `processed` row
  is a no-op.

## Permission / Security Notes

- The worker uses the same Stripe credentials as the rest of the
  backend; no new secret surface.
- `last_error_redacted` must pass the existing redaction rules:
  no Stripe IDs, no PII.

## Activity Logging Notes

- The worker does **not** write activity rows. Activity is
  written by the producer (e.g.
  `workspace.deactivated` row from 0015) and by the webhook
  handler when Stripe confirms the action.

## Handoff Notes

- Task 10 producers depend on this task's worker contract for the
  actual Stripe call. Sequence: schema (02) → worker scaffold (23)
  → producer wiring (10).
- Task 12 backend test pass includes the worker integration
  tests above.
- Task 19 manual QA verifies that workspace deactivation
  successfully schedules the Stripe cancellation via the outbox.
