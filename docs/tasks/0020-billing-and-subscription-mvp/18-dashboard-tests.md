# 18. Dashboard pure-helper Vitest tests

## Goal

Add Vitest unit tests for dashboard billing helpers. Per
[apps/dashboard/CLAUDE.md](../../../apps/dashboard/CLAUDE.md), the
dashboard does not run component tests; this task covers pure
functions, hooks decision logic, and error mapping.

## Dependencies

- Tasks 13, 14, 15, 16, 20, 21 (the helpers under test).

## Scope

Add tests co-located with the helpers under
`apps/dashboard/src/modules/workspaces/billing/`:

### Plan-card / upgrade-page helpers

- `format-plan-price.test.ts`:
  - Formats cents to EUR currency string (e.g. `4900` → "€49").
  - Handles the yearly-per-month vs monthly distinction.
- `calculate-savings-percentage.test.ts`:
  - Given monthly + yearlyMonthly prices, returns rounded
    percentage saved.
  - Returns 0 for Free plan (both prices are 0).
- `plan-card-cta-state.test.ts` — exhaustively covers the matrix
  documented in task 14 §Current-plan-aware CTA matrix:
  - Free card + current = Free → disabled `Current plan`.
  - Free card + current = Pro → CTA `Schedule downgrade` →
    opens change-plan modal targeting Free →
    `cancelWorkspaceSubscription`.
  - Free card + current = Scale → CTA `Schedule downgrade` →
    same target.
  - Pro card + current = Free → CTA `Upgrade to Pro` → opens
    change-plan modal targeting Pro → `startWorkspaceCheckout`.
  - Pro card + current = Pro → disabled `Current plan`.
  - Pro card + current = Scale → CTA `Confirm downgrade` → opens
    change-plan modal targeting Pro →
    `changeWorkspaceSubscriptionPlan` (scheduled downgrade).
  - Scale card + current = Free → CTA `Upgrade to Scale` → opens
    change-plan modal → `startWorkspaceCheckout`.
  - Scale card + current = Pro → CTA `Confirm upgrade` → opens
    change-plan modal → `changeWorkspaceSubscriptionPlan`.
  - Scale card + current = Scale → disabled `Current plan`.
  - Enterprise contact block + any current → link `Contact us`
    (mailto or contact route), no change-plan modal target.
  - Missing `workspace.billing.change_plan` → all CTAs disabled
    with helper text `billing.readonly.helper`.

### Billing settings page helpers

- `format-status-label.test.ts`:
  - Maps each subscription status to its label key.
  - Handles `cancel_at_period_end` flag combined with status
    (produces `billing.status.canceling`).
- `format-status-banner.test.ts`:
  - Input `{ subscription_status, over_limit, cancel_at_period_end,
    pending_plan_key }` → output banner identifier
    (`past_due` | `over_limit` | `canceling` | `pending_change` |
    `active` | `free`).
  - Past-due wins over canceling.
  - Over-limit can coexist with active and is reported as
    additional banner.
- `cancel-dialog-state.test.ts`:
  - Dialog open/close state transitions.
- `parse-checkout-redirect-params.test.ts`:
  - Parses `?checkout=success` → hands off to billing-success
    view (task 21).
  - Parses `?checkout=cancelled` → silent strip.
  - Unknown values → silent strip.
- `usage-progress-percentage.test.ts`:
  - Given current + limit (or null for unlimited), returns the
    correct percentage and color-bucket.
  - Returns the "Unlimited" indicator for null limit (no progress
    bar).
- `usage-row-flag.test.ts`:
  - Given `(count, limit)`, returns `near_limit` at ≥ 80%,
    `limit_reached` at 100%, `over_limit` when `count > limit`,
    otherwise no flag.
- `downgrade-overrun-predicate.test.ts`:
  - Given `workspaceBillingUsage` and a target plan from
    `planCatalog`, returns true only when a finite target-plan limit
    would be exceeded.
  - Unlimited target limits never produce an overrun.
  - This helper is display-only and must not block mutations or call
    0022 enforcement helpers.

### Pending-webhook polling helper

- `checkout-return-poller.test.ts` — covers the polling state
  machine used by task 21:
  - Starts in `polling` when status is `free`.
  - Transitions to `done` when status becomes `active`.
  - Transitions to `timeout` after 30 ticks (60 seconds).
  - Manual refresh resets to `polling`.

### Error mapping

- `billing-error-map.test.ts`:
  - Known backend error codes mapped to user-friendly i18n keys:
	    `BILLING_NO_SUBSCRIPTION`,
	    `BILLING_INVALID_TARGET_PLAN`,
	    `BILLING_STRIPE_UPDATE_FAILED`,
	    `BILLING_SUBSCRIPTION_ALREADY_EXISTS`.
	  - No `PLAN_LIMIT_EXCEEDED` mapping in 0020; enforcement-specific
	    error copy is added by 0022.
	  - Unknown errors fall back to generic key.

### Permission helper

- `billing-permissions.test.ts`:
  - Each of the five `canFoo` helpers returns the right boolean
    against a permissions fixture.
  - **Permission-state matrix** for the billing settings actions
    row (per task 15): given a role + permission set, returns the
    correct enabled/disabled state for each of `change plan`,
    `manage billing`, `update payment method`, `schedule
    downgrade`, `reactivate`, with the read-only viewer case
    rendering helper text `billing.readonly.helper`.

## Non-scope

- Component / integration tests.
- E2E tests.
- Manual QA (task 19).

## Implementation Notes

- Tests follow the existing Vitest patterns in
  `apps/dashboard/src/modules/workspaces/*/lib/*.test.ts`.
- Use shared fixtures from `apps/dashboard/test/helpers/` for
  permissions and workspace context.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/billing/lib/*.test.ts`

## Acceptance Criteria

- All listed test cases pass.
- Tests are colocated with the helpers (no separate `__tests__`
  directory).
- Test coverage report shows the billing module's pure helpers are
  well-tested.

## Test Expectations

- This task IS the test task.

## Permission / Security Notes

- N/A (test code).

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 19 runs end-to-end manual QA, which exercises the helpers
  under real conditions.
