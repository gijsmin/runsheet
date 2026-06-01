# 13. Dashboard GraphQL documents + hooks

## Goal

Add gql.tada documents and React hooks for the billing queries +
mutations introduced in tasks 04, 05, 06, 08, and 22. Add
`usePermissions` helpers for the five new billing permission keys.

## Dependencies

- Tasks 04, 05, 06, 08, 22 (the GraphQL surface they introduce).

## Scope

### GraphQL documents

Under `apps/dashboard/src/graphql/`:

- **Queries**:
  - `queries/workspace-billing.ts` — `WorkspaceBillingQuery`
  - `queries/workspace-billing-usage.ts` — `WorkspaceBillingUsageQuery`
  - `queries/workspace-billing-invoices.ts` — `WorkspaceBillingInvoicesQuery`
  - `queries/plan-catalog.ts` — `PlanCatalogQuery`
- **Mutations**:
  - `mutations/start-workspace-checkout.ts` — `StartWorkspaceCheckoutMutation`
  - `mutations/change-workspace-subscription-plan.ts` — `ChangeWorkspaceSubscriptionPlanMutation`
  - `mutations/open-workspace-billing-portal.ts` — `OpenWorkspaceBillingPortalMutation`
  - `mutations/cancel-workspace-subscription.ts` — `CancelWorkspaceSubscriptionMutation`
  - `mutations/reactivate-workspace-subscription.ts` — `ReactivateWorkspaceSubscriptionMutation`
- **Fragments**:
  - `fragments/workspace-billing.ts` — `WorkspaceBillingFragment`
  - `fragments/plan.ts` — `PlanFragment`
  - `fragments/invoice.ts` — `InvoiceFragment`

Run `pnpm codegen` after document creation.

### React hooks

Under `apps/dashboard/src/modules/workspaces/billing/api/`:

- `use-workspace-billing.ts` — wraps the query; supports
  polling for task 21's pending-webhook state.
- `use-workspace-billing-usage.ts`
- `use-workspace-billing-invoices.ts` — wraps
  `workspaceBillingInvoices` with `first` / `after` pagination.
- `use-plan-catalog.ts`
- `use-start-workspace-checkout.ts`
- `use-change-workspace-subscription-plan.ts`
- `use-open-workspace-billing-portal.ts`
- `use-cancel-workspace-subscription.ts`
- `use-reactivate-workspace-subscription.ts`

Each follows the existing pattern from
`apps/dashboard/src/modules/workspaces/*/api/` (urql `useQuery` /
`useMutation` wrapper with error mapping).

### Permission helpers

Extend `apps/dashboard/src/lib/permissions/` (or the equivalent)
with:

- `canViewBilling(permissions)` — checks `workspace.billing.view`
- `canManageBilling(permissions)` — checks `workspace.billing.manage`
- `canChangePlan(permissions)` — checks `workspace.billing.change_plan`
- `canOpenBillingPortal(permissions)` — checks `workspace.billing.open_portal`
- `canViewInvoices(permissions)` — checks `workspace.billing.view_invoices`

These mirror the existing `canFoo` helpers and serve as
convenience-only frontend gates.

## Non-scope

- The Plans & Pricing page UI (task 14).
- The billing settings page UI (task 15).
- Stripe redirect wiring (task 16).
- Tests (task 18).

## Implementation Notes

- The invoice list uses the `workspaceBillingInvoices` GraphQL query
  from task 06. Do not add a REST invoice proxy in 0020.
- Keep invoice IDs and cursors opaque in the document shape. Do not
  request or display raw Stripe invoice, customer, or subscription
  IDs as standalone fields. Hosted invoice / PDF URLs from Stripe
  are allowed for the row actions.
- `WorkspaceBillingFragment` includes the nullable Stripe summary
  fields (`billingEmail`, `defaultPaymentMethod`,
  `nextPaymentAttemptAt`) so the active and past-due designs have a
  data source. The fragment must not include any raw Stripe IDs.
- Hooks should follow the existing autosave / mutation-error
  patterns used elsewhere in the dashboard.
- The redirect-after-checkout / redirect-after-portal flows live
  in tasks 14/15; this task just exposes the mutation hooks.

## Likely Files / Modules

- `apps/dashboard/src/graphql/queries/workspace-billing.ts`
- `apps/dashboard/src/graphql/queries/workspace-billing-usage.ts`
- `apps/dashboard/src/graphql/queries/workspace-billing-invoices.ts`
- `apps/dashboard/src/graphql/queries/plan-catalog.ts`
- `apps/dashboard/src/graphql/mutations/start-workspace-checkout.ts`
- `apps/dashboard/src/graphql/mutations/open-workspace-billing-portal.ts`
- `apps/dashboard/src/graphql/mutations/cancel-workspace-subscription.ts`
- `apps/dashboard/src/graphql/mutations/reactivate-workspace-subscription.ts`
- `apps/dashboard/src/graphql/fragments/workspace-billing.ts`
- `apps/dashboard/src/graphql/fragments/plan.ts`
- `apps/dashboard/src/graphql/fragments/invoice.ts`
- `apps/dashboard/src/modules/workspaces/billing/api/*.ts`
- `apps/dashboard/src/lib/permissions/*` (helper additions)

## Acceptance Criteria

- All gql.tada documents compile after codegen.
- All hooks expose the documented shape (loading / error / data /
  refetch / mutate).
- Invoice hook exposes pagination helpers and uses only the GraphQL
  invoice connection from task 06.
- Five new `canFoo` permission helpers exist and resolve correctly
  against the existing permissions payload.

## Test Expectations

- Hook tests deferred to task 18.

## Permission / Security Notes

- Frontend helpers are convenience; backend remains authoritative.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 14 (Plans & Pricing page) uses `usePlanCatalog` +
  `useStartWorkspaceCheckout` + `useChangeWorkspaceSubscriptionPlan`.
- Task 15 (billing settings page) uses everything from this task.
- Task 16 wires Checkout / Customer Portal redirect handling (no
  Stripe Elements in MVP).
- Task 20 (change-plan modal) consumes the mutation hooks.
- Task 21 (billing success) consumes `useWorkspaceBilling` with
  polling.
