# 06. Downgrade-overrun helper

## Goal

Implement `planDowngradeOverrun(workspaceId, targetPlanKey)` that
returns the list of resources that would exceed the target plan's
limits. Used by the dashboard's downgrade-confirmation dialog
(task 09) to warn the user before they downgrade.

## Dependencies

- Task 02 (entitlements helpers).

## Scope

### Helper

In `apps/api/src/modules/billing/entitlements/plan-downgrade-overrun.ts`:

```ts
export async function planDowngradeOverrun(
  repos,
  workspaceId: string,
  targetPlanKey: PlanKey,
): Promise<{
  wouldExceed: Array<{
    resource: string;
    current: number;
    targetLimit: number;
  }>;
}>;
```

Implementation:

1. Load the target plan from `PLAN_CATALOG`.
2. For each enforced resource:
   - Active events: compare count to `targetPlan.limits.activeEvents`.
   - Workspace users: compare count to
     `targetPlan.limits.workspaceUsers`.
   - For per-event limits (attendees / guestlists / partner
     orders): compare each event's count to the
     corresponding limit and include any event that exceeds.
3. Collect violations.
4. Return.

If the target plan's limit is `null` (unlimited), no violation for
that resource.

If the workspace's current plan already has the resource over-limit
on the current plan, those resources are also surfaced (they
remain over-limit; the downgrade doesn't fix them).

### GraphQL exposure

Add a GraphQL query (or use a synthesized internal call from task
09's dialog — implementation chooses):

```graphql
extend type Query {
  planDowngradeOverrun(
    workspaceId: ID!
    targetPlanKey: PlanKey!
  ): PlanDowngradeOverrunPayload!
}

type PlanDowngradeOverrunPayload {
  wouldExceed: [PlanDowngradeOverrunViolation!]!
}

type PlanDowngradeOverrunViolation {
  resource: String!
  current: Int!
  targetLimit: Int!
}
```

Authorization: `requireWorkspacePermission(ctx, workspaceId, "workspace.billing.change_plan")`.

### Use sites

- Dashboard downgrade-confirmation dialog (task 09) calls this query
  before showing the dialog.
- Backend reconciliation job (task 03) does NOT call this — that's
  for current-plan recompute, not target-plan preview.

## Non-scope

- The dashboard dialog itself (task 09).
- Stripe Customer Portal is not used for plan downgrades in
  0020/0022. Downgrade pre-flight applies to in-app downgrade and
  cancel flows only. Billing portal payment-method and invoice
  actions do not trigger this dialog.
- Tests (task 07).

## Implementation Notes

- The helper is a read-only computation; it does NOT mutate state.
- Performance: per-workspace per-call latency includes one COUNT
  per resource per event. For workspaces with many events, this
  can be slow. Recommendation: cap the dialog's enumerated event
  list to the top-N largest events (e.g. 10) and summarize the
  rest as "X more events also exceed".
- Use the same helpers from task 02 internally where possible to
  avoid duplicating count logic.

## Likely Files / Modules

- `apps/api/src/modules/billing/entitlements/plan-downgrade-overrun.ts` (new)
- `apps/api/src/modules/billing/queries/plan-downgrade-overrun.ts` (new — GraphQL resolver)
- `apps/api/schema/billing.schema.graphql` (extend Query)

## Acceptance Criteria

- Helper returns the correct violations list for a workspace
  whose current usage exceeds the target plan's limits.
- Returns empty list when workspace fits within the target plan.
- GraphQL query exposes the helper with documented authorization.
- Cross-workspace ID returns `NOT_FOUND`.

## Test Expectations

- Unit tests for the helper in task 07.
- Integration tests in task 07 confirm GraphQL query behavior.

## Permission / Security Notes

- `workspace.billing.change_plan` permission gates the query
  (matches the cancel/reactivate mutations).

## Activity Logging Notes

- N/A (read-only query).

## Handoff Notes

- Task 09 uses this query to populate the downgrade dialog.
