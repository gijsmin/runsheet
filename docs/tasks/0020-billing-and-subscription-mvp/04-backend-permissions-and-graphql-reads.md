# 04. Backend permissions + GraphQL read queries

## Goal

Add the five new billing permission keys to the catalog, update
the seeded role assignments, and implement the three read-only
GraphQL queries: `workspaceBilling`, `workspaceBillingUsage`,
`planCatalog`.

## Dependencies

- Task 03 (plan catalog + entitlement shell).

## Scope

### Permission catalog

In `apps/api/src/core/permissions/permissions.constants.ts`:

- Add five keys:
  - `workspace.billing.view`
  - `workspace.billing.manage`
  - `workspace.billing.change_plan`
  - `workspace.billing.open_portal`
  - `workspace.billing.view_invoices`
- Update the seeded role permission sets in
  `apps/api/src/core/permissions/roles.constants.ts`:
  - **Owner**: gains all five.
  - **Admin**: gains `workspace.billing.view` and
    `workspace.billing.view_invoices`.
  - All other seeded roles: none.
- Existing seeded-role helpers may derive Admin permissions from a
  broad catalog allowlist. If the implementation adds a new
  permission category or includes the new keys in a global catalog,
  explicitly exclude `workspace.billing.manage`,
  `workspace.billing.change_plan`, and
  `workspace.billing.open_portal` from Admin. Admin must remain the
  canonical read-only billing viewer.

### GraphQL SDL additions

Per spec §API or Handler Changes. Add (or extend) the relevant
schema files under `apps/api/schema/`:

```graphql
enum PlanKey { FREE PRO SCALE ENTERPRISE }
enum BillingInterval { MONTHLY YEARLY }
enum SubscriptionStatus { FREE TRIALING ACTIVE PAST_DUE CANCELED UNPAID INCOMPLETE }

type WorkspaceBilling { ... }
type BillingPaymentMethod { ... }
type WorkspaceBillingUsage { ... }
type Plan { ... }
type PlanLimits { ... }
type PlanFeatures { ... }

extend type Query {
  workspaceBilling(workspaceId: ID!): WorkspaceBilling!
  workspaceBillingUsage(workspaceId: ID!): WorkspaceBillingUsage!
  planCatalog: [Plan!]!
}
```

Full field shapes per spec.

### Resolvers

- `workspaceBilling`: `requireWorkspacePermission(workspaceId, "workspace.billing.view")`; returns the row from `workspace_billing`. Nullable live Stripe summary fields (`billingEmail`, `defaultPaymentMethod`, `nextPaymentAttemptAt`) are declared in SDL but return null until task 06 installs the Stripe SDK and enriches the resolver.
- `workspaceBillingUsage`: same permission check; calls
  `getUsageForWorkspace` from task 03's entitlement service.
- `planCatalog`: no auth; returns `PLAN_CATALOG` mapped to GraphQL
  shape.

### Frontend permission helpers (deferred to task 13)

This task does NOT add frontend helpers; task 13 does.

## Non-scope

- Mutations (tasks 05, 06, 07, 08).
- `workspaceBillingInvoices` GraphQL surface and resolver (task 06);
  it depends on the Stripe SDK from task 05.

## Implementation Notes

- The new types extend the existing GraphQL surface; run
  `pnpm codegen` after SDL edits.
- The `Plan` type's `limits` and `features` shapes are exhaustive
  — every feature flag from the locked catalog is a GraphQL field.
  This makes the catalog stable against the schema; future feature
  flags require explicit SDL additions.
- `planCatalog` resolver returns the catalog with prices in cents
  and currency as lowercase ISO; the dashboard formats display.
- `workspaceBillingUsage` returns per-resource limits as nullable
  ints (null = unlimited), mirroring the catalog.
- `WorkspaceBilling.defaultPaymentMethod` exposes only brand, last4,
  and expiry fields. It never exposes Stripe payment method IDs or
  raw card data.
- The reserved `workspace.manage_billing (future)` placeholder is
  not removed from any data structure (it was never wired); it is
  removed only from the documentation in task 01.
- Permission catalog category changes are allowed only as needed to
  add billing keys. Keep naming `workspace.billing.*`; do not reuse
  the old `workspace.manage_billing` placeholder.
- Cross-workspace ID handling must match the 0014 enumeration-safety
  pattern required by the spec: callers with no active membership in
  the target workspace receive `NOT_FOUND`, while active members who
  lack the billing permission receive `FORBIDDEN`. If the generic
  permission helper cannot distinguish those cases directly, wrap it
  with the existing workspace-access lookup pattern before checking
  the billing permission.

## Likely Files / Modules

- `apps/api/src/core/permissions/permissions.constants.ts`
- `apps/api/src/core/permissions/roles.constants.ts`
- `apps/api/schema/billing.schema.graphql` (new)
- `apps/api/schema/root.schema.graphql` (extend Query)
- `apps/api/src/modules/billing/queries/workspace-billing.ts` (new)
- `apps/api/src/modules/billing/queries/workspace-billing-usage.ts` (new)
- `apps/api/src/modules/billing/queries/plan-catalog.ts` (new)
- `apps/api/generated/` (regenerated)

## Acceptance Criteria

- Five new permission keys exist in the catalog.
- Owner and Admin system roles have the documented permissions; Admin
  is explicitly denied the Owner-only billing-management keys.
- Three new queries are exposed via SDL.
- `workspaceBilling` and `workspaceBillingUsage` reject without
  permission with `FORBIDDEN`.
- Cross-workspace access returns `NOT_FOUND` (matches 0014
  enumeration convention).
- `planCatalog` is public (no auth check); returns the four-plan
  list.
- All three resolvers return the documented shapes.
- `workspaceBilling` includes nullable Stripe summary fields, with
  null values before task 06 enrichment.

## Test Expectations

- Permission tests: Owner can read both workspace queries; Admin
  can read `workspaceBilling` and `workspaceBillingUsage`; lesser
  roles cannot.
- `planCatalog` returns the locked four plans (snapshot test).
- Cross-workspace test: `workspaceBilling(workspaceId=otherWorkspaceId)`
  returns `NOT_FOUND`.

## Permission / Security Notes

- The five new permission keys follow the
  `domain.resource.action` convention from
  [docs/ai/CONVENTIONS.md §Permission Naming](../../ai/CONVENTIONS.md).
- The reserved future placeholder concept `workspace.manage_billing`
  is replaced by these five concrete keys; this is a docs/spec
  statement only since the placeholder was never wired into code.
- Workspace isolation is enforced via the canonical
  `requireWorkspacePermission` helper.

## Activity Logging Notes

- N/A in this task (read-only queries).

## Handoff Notes

- Task 05 adds the first mutation (`startWorkspaceCheckout`); it
  uses `workspace.billing.change_plan` from this task's catalog.
- Task 13 adds the frontend `usePermissions` helpers that mirror
  these keys.
