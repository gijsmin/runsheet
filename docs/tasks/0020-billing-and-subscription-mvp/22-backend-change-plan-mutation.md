# 22. Backend `changeWorkspaceSubscriptionPlan` mutation

## Goal

Implement the GraphQL mutation
`changeWorkspaceSubscriptionPlan(workspaceId, planKey, interval): WorkspaceBilling!`
per spec §API or Handler Changes. Handles **paid-to-paid** plan
changes (Pro ↔ Scale and same-plan interval changes) by updating
the existing Stripe subscription. Never creates a second Checkout
session.

## Dependencies

- Task 02 (schema migration — the `workspace_billing` table now
  carries `pending_plan_key`, `pending_interval`,
  `pending_effective_at`, `stripe_subscription_schedule_id`).
- Task 05 (Stripe SDK installed; `getOrCreateStripeCustomer`
  helper).
- Task 07 (webhook route that consumes
  `customer.subscription.updated` and clears pending fields when
  a scheduled phase applies).
- Task 08 (`cancelWorkspaceSubscription` and
  `reactivateWorkspaceSubscription` exist as reference patterns).

## Scope

### GraphQL surface

Add to the existing billing SDL (task 04 / 05 produced the rest):

```graphql
extend type Mutation {
  changeWorkspaceSubscriptionPlan(
    workspaceId: ID!
    planKey: PlanKey!
    interval: BillingInterval!
  ): WorkspaceBilling!
}
```

Run `pnpm codegen` after the SDL change.

### Resolver behavior

`changeWorkspaceSubscriptionPlan(workspaceId, planKey, interval)`:

1. `requireWorkspacePermission(ctx, workspaceId, "workspace.billing.change_plan")`.
2. Reject with `BILLING_INVALID_TARGET_PLAN` when `planKey = FREE`
   (use `cancelWorkspaceSubscription`) or `planKey = ENTERPRISE`
   (sales-led).
3. Reject when `workspaces.deactivated_at IS NOT NULL` (central
   guard).
4. Reject with `BILLING_NO_SUBSCRIPTION` if
   `workspace_billing.stripe_subscription_id IS NULL`. Free
   workspaces must use `startWorkspaceCheckout` (task 05).
5. **Idempotency:** if the workspace is already on
   `(planKey, interval)` and no pending change is queued, return
   the current `workspace_billing` row without calling Stripe.
6. Determine direction from the current plan tier and target plan
   tier:
   - **Upgrade** (Pro → Scale, or same-plan interval upgrade
     monthly → yearly):
     - Look up the target Stripe price id from `PLAN_CATALOG`.
     - Call `stripe.subscriptions.update(stripeSubscriptionId, {
         items: [{ id: <current item id>, price: <new price id> }],
         proration_behavior: 'always_invoice',
         billing_cycle_anchor: 'now',
       })`. The customer is invoiced for the prorated difference
       immediately.
     - If product later decides to defer the prorated charge to
       the next invoice, switch to
       `proration_behavior: 'create_prorations'` and update the
       UI copy via tasks 17 / 20 to say "Prorations are added to
       your next invoice." `create_prorations` alone does **not**
       charge immediately.
   - **Downgrade** (Scale → Pro, or same-plan interval downgrade
     yearly → monthly):
     - Create or update a Stripe Subscription Schedule so the
       phase change applies at `current_period_end`. The
       canonical sequence:
       1. `stripe.subscriptionSchedules.create({
            from_subscription: stripeSubscriptionId
          })` to wrap the existing subscription in a schedule.
       2. `stripe.subscriptionSchedules.update(scheduleId, {
            phases: [
              {  // current phase, unchanged
                items: [{ price: <current price id>, quantity: 1 }],
                start_date: <current period start>,
                end_date: <current period end>,
              },
              {  // new phase at the target price
                items: [{ price: <target price id>, quantity: 1 }],
                start_date: <current period end>,
              },
            ],
            proration_behavior: 'none',
          })`.
     - **Do not** describe plain `subscriptions.update` with
       `proration_behavior: 'none'` as a scheduled change; that
       applies the price change immediately.
     - Persist on `workspace_billing` in the same DB transaction
       as the Stripe call's success:
       - `pending_plan_key = <target plan>`
       - `pending_interval = <target interval>`
       - `pending_effective_at = <current_period_end>`
       - `stripe_subscription_schedule_id = <schedule id>`
     - Current `plan_key` / `billing_interval` stay the same;
       the user keeps Scale (or current tier) until the phase
       boundary.
   - **Same-tier interval upgrade** (Pro monthly → Pro yearly):
     treat as the upgrade path above. Same-tier interval
     downgrade (Pro yearly → Pro monthly): treat as the
     downgrade path.
7. Persist the resulting state in `workspace_billing` (immediate
   upgrades update `plan_key`, `billing_interval`,
   `current_period_end` as needed; scheduled downgrades update
   only the `pending_*` columns).
8. Write `billing.plan_changed` activity row through the
   activity wrapper (task 07's
   `apps/api/src/modules/billing/activity.ts`). Metadata:
   `{ from_plan_key, to_plan_key, from_interval, to_interval,
   effective_at }`. `effective_at` is `now()` for immediate
   upgrades and `current_period_end` for scheduled downgrades.
9. Return the refreshed `workspace_billing` row (which now
   exposes the `pending_*` fields via the type extension in task
   E.1 of the spec).

### Error codes

- `BILLING_NO_SUBSCRIPTION` — no active paid subscription.
- `BILLING_INVALID_TARGET_PLAN` — target is `FREE` or
  `ENTERPRISE`.
- `BILLING_STRIPE_UPDATE_FAILED` — Stripe API rejected the call
  (signature, network, schedule conflict). Surface the redacted
  Stripe message in the structured log; return a generic
  user-facing message via the dashboard error map.
- `BILLING_SUBSCRIPTION_ALREADY_EXISTS` — surfaced by
  `startWorkspaceCheckout` (task 05), referenced here for the
  dashboard error map.

### Pending-state lifecycle

- The webhook handler (task 07) clears `pending_plan_key`,
  `pending_interval`, `pending_effective_at`,
  `stripe_subscription_schedule_id` when the Stripe Subscription
  Schedule advances into the target phase and Stripe emits
  `customer.subscription.updated`. It must not duplicate the
  `billing.plan_changed` activity row written by this mutation when
  the schedule was created.
- If a user cancels the pending change before the effective date
  (a future scope; not in MVP), they would need to call the
  schedule-release helper. MVP does not expose this in the UI;
  the user can wait until the schedule applies or contact
  support.

## Non-scope

- `startWorkspaceCheckout` (task 05).
- `cancelWorkspaceSubscription` / `reactivateWorkspaceSubscription`
  (task 08).
- The dashboard change-plan modal (task 20).
- The dashboard hooks (task 13 wires the gql.tada document and
  React hook for this mutation).
- Webhook handling (task 07 owns the schedule-released path).

## Implementation Notes

- Use `SELECT FOR UPDATE` on `workspace_billing` when updating
  the row to avoid a race with concurrent webhook processing.
- The Stripe call happens **inside** the resolver (synchronous,
  interactive). This is intentional — `changeWorkspaceSubscriptionPlan`
  is not a candidate for the `billing_action_outbox`. The outbox
  is reserved for non-interactive post-commit actions (workspace
  deactivation cancellation, background cleanup).
- Wrap the Stripe call and the DB updates in a single transaction
  pattern: do the Stripe call first, then update the local row
  inside the DB transaction. If the DB update fails after Stripe
  succeeded, log a structured warning so a reconciliation job
  can catch the drift (the next webhook will also sync state).
- Idempotency rule (step 5) protects against double-clicks and
  duplicate retries.
- Stripe Subscription Schedules occasionally need a
  `subscription_id` parameter or a `from_subscription` parameter
  depending on SDK version; pin the version and use the API
  conventions documented in the Stripe Node SDK for the pinned
  version.

## Likely Files / Modules

- `apps/api/src/modules/billing/mutations/change-workspace-subscription-plan.ts` (new)
- `apps/api/src/graphql/schema/billing.graphql` (extend with
  the new mutation)
- `apps/api/src/modules/billing/helpers/stripe-update-subscription.ts` (new — wraps the Stripe upgrade call)
- `apps/api/src/modules/billing/helpers/stripe-schedule-downgrade.ts` (new — wraps the Stripe Subscription Schedule call)
- `apps/api/src/modules/billing/activity.ts` (already exists from
  task 07; extend if the metadata shape changes)

## Acceptance Criteria

- Mutation registered in the GraphQL schema; resolves with the
  documented payload.
- Permission check enforced (`workspace.billing.change_plan`).
- `FREE` and `ENTERPRISE` targets rejected with
  `BILLING_INVALID_TARGET_PLAN`.
- No-subscription workspaces rejected with
  `BILLING_NO_SUBSCRIPTION`.
- Idempotency: calling with the current state returns the row
  without a Stripe call.
- **Pro → Scale upgrade**: Stripe receives `subscriptions.update`
  with `proration_behavior='always_invoice'`. Local row updates
  to Scale; activity row written.
- **Scale → Pro downgrade**: Stripe receives a Subscription
  Schedule create / update; `pending_plan_key='pro'`,
  `pending_interval`, `pending_effective_at`,
  `stripe_subscription_schedule_id` populated. Current plan
  stays Scale until phase boundary.
- Same-plan interval changes work via the same paths.
- **Never creates a second Stripe Checkout session.**
- Activity log row `billing.plan_changed` with metadata
  `{ from_plan_key, to_plan_key, from_interval, to_interval,
  effective_at }`. No Stripe IDs in metadata.

## Test Expectations

- Backend integration tests with a mocked Stripe SDK:
  - Pro → Scale calls
    `stripe.subscriptions.update(..., { proration_behavior: 'always_invoice', ... })`.
    Local row updates immediately.
  - Scale → Pro calls
    `stripe.subscriptionSchedules.create / .update`. Local row
    populates `pending_*` fields; current plan unchanged.
  - Same-tier interval upgrade / downgrade follows the matching
    path.
  - Free target rejected with `BILLING_INVALID_TARGET_PLAN`.
  - Enterprise target rejected.
  - Free workspace (no subscription) rejected with
    `BILLING_NO_SUBSCRIPTION`.
  - Read-only billing viewer (Admin) rejected with `FORBIDDEN`.
  - Idempotent retry (call with current state) returns row
    without a Stripe call.
  - Stripe API failure surfaces `BILLING_STRIPE_UPDATE_FAILED`;
    local state unchanged.
  - Webhook integration: simulate a `customer.subscription.updated`
    matching the pending schedule's phase boundary and verify
    the pending fields are cleared and `plan_key` updates.

## Permission / Security Notes

- The mutation accepts only plan-level inputs; the actual Stripe
  price ids are server-side via `PLAN_CATALOG`. The caller
  cannot inject a Stripe price id.
- All Stripe responses are server-side. `stripe_subscription_id` and
  `stripe_subscription_schedule_id` are persisted on
  `workspace_billing` for server-side lookup but are **not** exposed
  on the public `WorkspaceBilling` GraphQL type. Dashboard state uses
  `pendingPlanKey`, `pendingInterval`, and `pendingEffectiveAt`
  instead.

## Activity Logging Notes

- `billing.plan_changed` row written through the activity wrapper
  (no Stripe IDs in metadata).

## Handoff Notes

- Task 13 adds the gql.tada document and hook.
- Task 20 wires the hook into the change-plan modal.
- Task 12 picks up the integration tests above into the backend
  test PR.
- Task 19 manual QA exercises the upgrade and scheduled-downgrade
  paths.
