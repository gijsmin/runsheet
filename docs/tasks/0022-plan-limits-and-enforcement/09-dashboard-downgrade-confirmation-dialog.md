# 09. Dashboard downgrade-confirmation dialog

## Goal

Build the confirmation dialog that surfaces over-limit resources
when the user initiates a downgrade through the in-app
`cancelWorkspaceSubscription` flow. Calls the
`planDowngradeOverrun` query from task 06 to populate the dialog.

## Dependencies

- Task 06 (downgrade overrun helper + GraphQL query).
- Task 08 (upgrade prompts + over-limit banner).

## Scope

### Use sites

The dialog appears at two decision points:

1. **In-app cancel** (from `cancelWorkspaceSubscription`): when the
   user clicks Cancel on the billing settings page, the dialog
   first checks downgrade overrun (target plan = Free at period
   end) and surfaces the violation list before confirming.

2. **Plan switch via in-app upgrade flow**: when 0020's in-app
   paid-to-paid downgrade path is available, it uses the same
   overrun check before confirming the scheduled downgrade.

The dialog is **not** triggered by Stripe-Portal-driven
downgrades. 0020 does not make Portal plan changes self-service; if a
Stripe-side administrative change happens, the dashboard sees the
result via webhook and surfaces the over-limit banner (task 08) once
the change applies.

### Dialog content

Title: "Cancel your subscription?"

Body (when no overrun): existing cancel-confirmation copy from
0020 task 15 (the user will revert to Free at period end; data
preserved).

Body (when overrun present): existing cancel copy PLUS:

- "After your subscription ends, your workspace will be over the
  following Free plan limits:"
- Per-resource list:
  - "Active events: {current} / {targetLimit}"
  - "Workspace users: {current} / {targetLimit}"
  - "Largest event has {current} attendees / {targetLimit} limit"
  - (and so on for any other violated resources)
- "Your data will not be deleted. You'll need to upgrade or
  reduce usage to add new resources of these types."

Buttons:

- Confirm: "Cancel at end of period" (destructive style).
- Cancel: "Keep my subscription".

### Wiring

In `apps/dashboard/src/modules/workspaces/billing/components/cancel-subscription-dialog.tsx`
(from 0020 task 15):

- Extend the dialog to call `planDowngradeOverrun(workspaceId, FREE)`
  when it opens.
- Render the violation list when present.
- The Confirm button calls `cancelWorkspaceSubscription` as
  before; the violation rendering is a UI overlay, not a gate.

### Pre-flight failure

If `planDowngradeOverrun` returns an error (network failure,
permission denied), the dialog falls back to the simple
confirmation without the violation list. The user can still
confirm; the over-limit banner appears post-downgrade if any
violations end up applying.

## Non-scope

- Backend changes (those live in task 06).
- i18n keys + tests (task 10).
- Billing Portal downgrade pre-flight. 0020/0022 keep plan
  downgrades in the authenticated dashboard flow.

## Implementation Notes

- The dialog already exists from 0020 task 15; this task extends
  rather than rewrites.
- Use the existing `@runsheet/ui` Dialog primitive (focus trap,
  Escape to cancel).
- The violation list renders as a small bulleted list inside the
  dialog body. No tables; keep the dialog compact.
- Loading state while `planDowngradeOverrun` is in flight: a
  small spinner replaces the violation-list section. The Confirm
  button is enabled either way (cancel without seeing the violation
  list is allowed; it's a warning, not a gate).

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/billing/components/cancel-subscription-dialog.tsx` (extend from 0020 task 15)
- `apps/dashboard/src/modules/workspaces/billing/api/use-plan-downgrade-overrun.ts` (new hook)
- `apps/dashboard/src/graphql/queries/plan-downgrade-overrun.ts` (new gql.tada document)

## Acceptance Criteria

- Dialog calls `planDowngradeOverrun` on open and renders the
  violations.
- Violations are formatted per the documented copy.
- Empty-violations case: only the existing cancel-confirmation
  copy renders.
- Pre-flight failure: dialog still works; falls back to simple
  cancel.
- Confirm button calls `cancelWorkspaceSubscription` as before.

## Test Expectations

- Pure-helper tests in task 10:
  - Violation-list render-decision predicate.
  - Pre-flight-failure fallback path.

## Permission / Security Notes

- The query is gated by `workspace.billing.change_plan` per task
  06; matches the cancel mutation's gate.

## Activity Logging Notes

- N/A (no new activity; cancel mutation writes its existing row).

## Handoff Notes

- Task 10 adds i18n + tests + manual QA.
