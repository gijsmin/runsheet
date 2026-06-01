# 08. Backend cancel + reactivate mutations

## Goal

Expose `cancelWorkspaceSubscription` and
`reactivateWorkspaceSubscription` GraphQL mutations as the MVP
in-app surfaces for cancel/reactivate flows. Both write the
corresponding activity rows.

## Dependencies

- Task 07 (webhook route — these mutations make Stripe API calls
  but the final state sync happens via the webhook).

## Scope

### `cancelWorkspaceSubscription`

`cancelWorkspaceSubscription(workspaceId: ID!): WorkspaceBilling!`:

1. `requireWorkspacePermission(ctx, workspaceId, "workspace.billing.change_plan")`.
2. Central guard rejects deactivated workspaces.
3. Reject if `stripe_subscription_id IS NULL` with `INVALID_INPUT`.
4. Call `stripe.subscriptions.update(subId, { cancel_at_period_end: true })`.
5. Optimistically update local
   `workspace_billing.cancel_at_period_end = true`,
   `last_synced_at = now()`. The webhook will confirm and may
   adjust `current_period_end`.
6. Write `billing.subscription_canceled` activity row through the
   billing-activity wrapper from task 07. Metadata:
   `{ plan_key, cancel_at_period_end: true, effective_at: current_period_end }`.
7. Return the refreshed `workspace_billing`.

### `reactivateWorkspaceSubscription`

`reactivateWorkspaceSubscription(workspaceId: ID!): WorkspaceBilling!`:

1. Same permission + central-guard checks.
2. Reject if `cancel_at_period_end = false` with `INVALID_INPUT`.
3. Call `stripe.subscriptions.update(subId, { cancel_at_period_end: false })`.
4. Optimistically update local
   `workspace_billing.cancel_at_period_end = false`,
   `last_synced_at = now()`.
5. Write `billing.subscription_reactivated` activity row. Metadata:
   `{ plan_key }`.
6. Return the refreshed `workspace_billing`.

## Non-scope

- Webhook handling (task 07).
- Stripe Customer Portal cancel/reactivate UI. MVP Portal
  configuration disables customer cancellation; task 07 only handles
  Stripe Dashboard / accidental Portal-configuration drift
  defensively.
- Frontend wiring (task 13).

## Implementation Notes

- The in-app mutations are the canonical MVP user path for
  cancellation and reactivation. Stripe remains the source of truth
  for subscription state, and the next webhook reconfirms the
  optimistic local update.
- If the Stripe API call fails, the local update is rolled back and
  the mutation returns an error.
- The activity-row write is in the same transaction as the local
  optimistic update; if the local update fails, the activity row
  is not written.
- Failure scenarios:
  - Stripe API down: mutation returns 503-equivalent; user can
    retry.
  - Network race with a Stripe Dashboard / configuration-drift
    cancellation: the second call is a no-op at Stripe's end; local
    state converges via the next webhook.
  - Subscription already canceled (Stripe returns error): handle
    explicitly with a friendly error message.

## Likely Files / Modules

- `apps/api/src/modules/billing/mutations/cancel-workspace-subscription.ts` (new)
- `apps/api/src/modules/billing/mutations/reactivate-workspace-subscription.ts` (new)
- `apps/api/schema/billing.schema.graphql` (extend Mutation)

## Acceptance Criteria

- Both mutations exist with the documented authorization.
- `cancelWorkspaceSubscription` rejects when no subscription;
  succeeds when subscription exists.
- `reactivateWorkspaceSubscription` rejects when not pending-cancel;
  succeeds when `cancel_at_period_end = true`.
- Both mutations write the documented activity rows through the
  billing-activity wrapper from task 07.
- Stripe API call is awaited; failure rolls back local state.
- Cross-workspace access returns `NOT_FOUND`.
- Both mutations central-guard-reject deactivated workspaces.

## Test Expectations

- Backend integration tests with mocked Stripe SDK:
  - Cancel succeeds → Stripe API called with
    `cancel_at_period_end: true`; local row updated; activity row
    written.
  - Cancel without subscription → `INVALID_INPUT`.
  - Reactivate succeeds → Stripe API called; activity row written.
  - Reactivate without pending-cancel → `INVALID_INPUT`.
  - Stripe API failure → mutation returns error; local state
    unchanged.

## Permission / Security Notes

- `workspace.billing.change_plan` is Owner-only per task 04's
  seeded role assignments.

## Activity Logging Notes

- `billing.subscription_canceled`: metadata
  `{ plan_key, cancel_at_period_end, effective_at }`.
- `billing.subscription_reactivated`: metadata `{ plan_key }`.
- Both go through the type-safe wrapper from task 07; no Stripe IDs
  in metadata.

## Handoff Notes

- Task 13 adds the dashboard mutation documents / hooks. Task 15
  wires the cancel/reactivate buttons on the billing settings page.
- Task 19 (manual QA) exercises both flows in Stripe test mode.
