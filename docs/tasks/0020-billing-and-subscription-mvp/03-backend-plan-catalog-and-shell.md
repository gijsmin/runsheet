# 03. Backend plan catalog + entitlement service shell

## Goal

Create the locked `PLAN_CATALOG` server-side constant and the
read-only entitlement-service shell. **No enforcement yet** — that
belongs to 0022. This task establishes the single source of truth
for plan limits and feature flags so subsequent tasks (and 0022) can
build on top.

## Dependencies

- Task 02 (schema migration).

## Scope

- Create `apps/api/src/modules/billing/plan-catalog.ts` exporting:
  - `PLAN_CATALOG: Record<PlanKey, PlanConfig>` matching the locked
    four-plan grid from
    [0020 §Plan Catalog](../../specs/0020-billing-and-subscription-mvp.md):
    Free / Pro / Scale / Enterprise with exact EUR
    prices (in cents), limits (null = unlimited), and feature flags.
  - `getPlanConfig(planKey: PlanKey): PlanConfig`.
  - `PlanKey` enum type and Zod schema.
- Create `apps/api/src/modules/billing/entitlements/index.ts`
  exporting the shell signatures documented in
  [0022 §Entitlements service](../../specs/0022-plan-limits-and-enforcement.md).
  In this task, **only** the helpers needed by 0020's
  `workspaceBillingUsage` query are implemented; the rest are
  declared with the correct signature and throw
  `NOT_IMPLEMENTED_IN_THIS_SPEC` so 0022 can fill them in:
  - Implemented: `getPlanForWorkspace(workspaceId)`,
    `getUsageForWorkspace(workspaceId)`, `hasFeature(workspaceId, featureKey)`.
  - Shell-only (throws): `canCreateActiveEvent`, `canAddAttendee`,
    `canPublishEvent`, `canCreateGuestlist`,
    `canSubmitOrder`, `canInviteWorkspaceUser`.
- Wire the `PLAN_CATALOG` Stripe price ID fields from env vars:
  - `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_PRO_YEARLY`
  - `STRIPE_PRICE_SCALE_MONTHLY`, `STRIPE_PRICE_SCALE_YEARLY`
  - (No Stripe price IDs for `free` or `enterprise` in MVP.)
- Document the env vars in `apps/api/.env.example` with placeholder
  test-mode values.

## Non-scope

- Permissions and GraphQL queries (task 04).
- Stripe SDK install (task 05).
- Limit enforcement (task in 0022).
- `recomputeOverLimit` (0022).
- `workspaceBillingUsage` resolver — it's declared here but the
  query resolver lives in task 04 (which imports from this module).

## Implementation Notes

- The `PLAN_CATALOG` is a `const` object, not a database table.
  Stripe price IDs are injected from env at module load. If an env
  var is missing in production, surface a startup error.
- The entitlements service shell is named so 0022 can extend it
  without renames. Method signatures must match the 0022 spec
  exactly so 0022 is a pure-implementation patch.
- `getUsageForWorkspace` computes counts server-side per the locked
  counting rules in 0022 §Decisions Applied ("active events",
  "attendees per event = largest event's attendee count", etc.).
- `hasFeature(workspaceId, featureKey)` reads the plan from
  `workspace_billing.plan_key` and looks up the feature in
  `PLAN_CATALOG`.
- Throw a typed `EntitlementsNotImplementedError` from the shell
  helpers; 0022 task list replaces these with real implementations.
- This file is the only place plan-related logic should live.
  Convention / linting rule (to be enforced via PR review in task
  02 of 0022) forbids any `plan === 'pro'` checks outside this
  module.

## Likely Files / Modules

- `apps/api/src/modules/billing/plan-catalog.ts` (new)
- `apps/api/src/modules/billing/entitlements/index.ts` (new)
- `apps/api/src/modules/billing/entitlements/errors.ts` (new — types)
- `apps/api/src/app/config.ts` (env var addition + boot-time
  validation)
- `apps/api/.env.example` (document the new env vars)

## Acceptance Criteria

- `PLAN_CATALOG` exports the four plans with exact prices, limits,
  and feature flags per spec §Plan Catalog.
- `getPlanConfig` lookup works for every plan key.
- `hasFeature` returns the correct boolean for known feature keys
  across all plans (spot-test in task 12 tests).
- `getUsageForWorkspace` returns counts using the documented
  counting rules.
- Four Stripe price-ID env vars are read at boot; missing vars cause
  a startup error.
- The unimplemented entitlement helpers throw a typed error so
  consumers can detect "0022 hasn't shipped yet".

## Test Expectations

- Unit tests: `getPlanConfig` for every key; `hasFeature` for a
  representative subset; the unimplemented helpers throw the
  expected error type.
- Integration test deferred to task 12 (which covers the full
  GraphQL surface).

## Permission / Security Notes

- N/A in this task. The entitlements service is consumed by
  resolvers; the resolvers handle permission checks.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 04 implements the GraphQL `workspaceBillingUsage` query that
  calls into this module.
- 0022 task 02 will replace the throwing shells with real
  enforcement helpers.
