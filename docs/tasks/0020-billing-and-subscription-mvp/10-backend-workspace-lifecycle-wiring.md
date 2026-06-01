# 10. Backend workspace lifecycle wiring

## Goal

Extend `createWorkspace` to insert a `workspace_billing` row in
the same transaction (so new workspaces don't depend on backfill).
Extend `deactivateWorkspace` to write a `billing_action_outbox`
row (`action_type='cancel_subscription_at_period_end'`) in the
same transaction — **the Stripe API call itself happens
post-commit in the outbox worker, never inside the deactivation
DB transaction.** Confirm `restoreWorkspace` does NOT
auto-reactivate.

## Dependencies

- Task 02 (schema migration, including the `billing_action_outbox`
  table).
- Task 05 (Stripe SDK + customer creation helper).
- Task 23 (`billing_action_outbox` worker that processes the row
  written here).

## Scope

### `createWorkspace` extension

In `apps/api/src/modules/workspaces/mutations/create-workspace.ts`,
inside the existing transaction:

- After the workspace row is inserted, insert a `workspace_billing`
  row with:
  - `workspace_id`: the new workspace's id
  - `plan_key`: `'free'`
  - `subscription_status`: `'free'`
  - All other columns: defaults (NULL / false)
- This is in the same transaction as workspace creation, so a new
  workspace always has a billing row.

### `deactivateWorkspace` extension

In `apps/api/src/modules/workspaces/mutations/deactivate-workspace.ts`:

- Inside the existing deactivation transaction, after the
  workspace row is marked `deactivated_at`:
  - Read `workspace_billing` for the workspace.
  - If `stripe_subscription_id IS NULL`, skip.
  - Otherwise, **insert a `billing_action_outbox` row** with:
    - `workspace_id`: the deactivated workspace.
    - `action_type`: `'cancel_subscription_at_period_end'`.
    - `stripe_subscription_id`: copied from `workspace_billing`.
    - `payload`: `{}` (no extra parameters needed; the worker
      reads the subscription id from the row).
    - `status`: `'pending'`, `next_retry_at`: `now()`.
- **No Stripe API call happens inside the deactivation
  transaction.** The outbox worker (task 23) drains the row
  post-commit and calls
  `stripe.subscriptions.update(subId, { cancel_at_period_end: true })`.
  If Stripe is unreachable, the worker retries with backoff; the
  deactivation has already committed.
- The webhook (task 07) confirms the cancellation when Stripe
  processes it; `workspace_billing.cancel_at_period_end` updates
  via `customer.subscription.updated`.

### `restoreWorkspace` extension

In `apps/api/src/modules/workspaces/mutations/restore-workspace.ts`:

- **No change to subscription state.** The spec locks: restore does
  NOT auto-reactivate the subscription. Add a code comment
  referencing 0020 §Workspace deactivation interaction.
- If a user wants the subscription back, they re-checkout via the
  billing settings page.

### Spec 0015 amendment (already covered by task 01 of this directory)

Confirm that 0015's §Deferred Future Work in the spec file has
been updated to reflect that billing-deactivation interaction is
now implemented here. Coordinate with task 01.

## Non-scope

- Other workspace mutations (update, etc.) — they don't interact
  with billing.
- The outbox worker implementation (task 23).
- Frontend behavior on `restore` (UI shows the workspace is back
  on Free if the prior subscription has been canceled — covered
  by task 15's billing settings page).

## Implementation Notes

- **Do not call Stripe inside the deactivation DB transaction.**
  Long-lived transactions and ROLLBACK on Stripe timeout are the
  exact problem the outbox prevents. The outbox row is the
  durable hand-off; the worker (task 23) makes the Stripe call
  after commit.
- The outbox row uses `action_type='cancel_subscription_at_period_end'`
  so task 23's worker dispatches to the matching action handler.
- Producer wiring skips enqueue when the workspace has no current
  `stripe_subscription_id`, when local billing already has
  `cancel_at_period_end=true`, or when an active
  `pending` / `processing` / `failed` row for the same
  workspace/action already exists.
- The cancel-at-period-end behavior is consistent with Stripe's
  customer-friendly default: the user keeps service until the end
  of the billing period they've already paid for. Immediate
  cancellation is a separate flow not exposed in MVP.
- Code-comment the `restoreWorkspace` behavior to prevent a future
  contributor from "fixing" the asymmetry; the asymmetry is
  deliberate.

## Likely Files / Modules

- `apps/api/src/modules/workspaces/mutations/create-workspace.ts`
- `apps/api/src/modules/workspaces/mutations/deactivate-workspace.ts`
- `apps/api/src/modules/workspaces/mutations/restore-workspace.ts`
  (code comment + tests)
- `apps/api/src/modules/billing/helpers/enqueue-deactivation-cancel.ts` (new — wraps the outbox row insert)

## Acceptance Criteria

- `createWorkspace` inserts a `workspace_billing` row with
  `plan_key='free'` in the same transaction as workspace creation.
- `deactivateWorkspace` inserts a `billing_action_outbox` row
  (`action_type='cancel_subscription_at_period_end'`) in the same
  transaction as the deactivation when
  `stripe_subscription_id IS NOT NULL`. No Stripe API call happens
  inside the deactivation transaction.
- Outbox row is processed by the worker (task 23) post-commit;
  Stripe unreachability never rolls back the deactivation.
- `restoreWorkspace` does NOT touch billing state.
- Subsequent `customer.subscription.updated` webhook event
  reflects the cancel-at-period-end correctly.
- Subsequent `customer.subscription.deleted` webhook downgrades to
  Free (via task 07).

## Test Expectations

- Backend integration tests:
  - New workspace creation: `workspace_billing` row exists with
    `plan_key='free'`.
  - Deactivating a workspace with an active Stripe subscription:
    a `billing_action_outbox` row exists with
    `action_type='cancel_subscription_at_period_end'` and
    `status='pending'` in the same transaction as the
    deactivation. No Stripe API call is made inside the
    transaction.
  - Outbox worker (task 23) tests cover the actual Stripe API
    invocation and retry/backoff behavior.
  - Deactivating a workspace when Stripe API later fails: the
    deactivation has already committed; the outbox row stays
    `failed` and retries per task 23's worker schedule.
  - Restoring a workspace with a previously-active subscription:
    no outbox row is written; subscription remains canceled in
    our local state until Stripe processes (or until the user
    re-checkouts).

## Permission / Security Notes

- The deactivation cancel uses the workspace's
  `stripe_subscription_id` directly; no new permission check
  needed beyond the existing 0015 deactivation permission.

## Activity Logging Notes

- This task does not write new activity rows. The existing
  `workspace.deactivated` / `workspace.restored` rows from 0015
  remain authoritative.

## Handoff Notes

- Task 12 (backend tests) exercises these flows end-to-end.
- Task 19 (manual QA) verifies in Stripe test mode that
  deactivation + restore behaves correctly.
