# 02. Backend entitlements service implementation

## Goal

Replace the throwing shells in the 0020 entitlement service
(`apps/api/src/modules/billing/entitlements/`) with real
implementations of `canCreateActiveEvent`, `canPublishEvent`,
`canAddAttendee`, `canCreateGuestlist`, `canSubmitOrder`,
`canInviteWorkspaceUser`.

## Dependencies

- 0020 task 03 (entitlement-service shell, plan-catalog constant).
- 0020 task 02 (workspace_billing schema).

## Scope

### Helper implementations

In `apps/api/src/modules/billing/entitlements/index.ts` (replacing
shells from 0020 task 03):

```ts
export async function canCreateActiveEvent(
  repos,
  workspaceId,
): Promise<{ ok: true } | { ok: false; reason: "limit"; current: number; limit: number }> {
  const plan = await getPlanForWorkspace(repos, workspaceId);
  const limit = plan.limits.activeEvents;
  if (limit === null) return { ok: true };
  const current = await repos.events.countActive(workspaceId);
  return current >= limit
    ? { ok: false, reason: "limit", current, limit }
    : { ok: true };
}

// similar for canInviteWorkspaceUser (counts active workspace memberships),
// canCreateGuestlist (per-event count), etc.
```

`canPublishEvent` aggregates: checks attendees + guestlists +
partner orders for the event vs the plan's per-event limits,
returns a `violations` list.

`canAddAttendee` returns the **soft-block** shape:
`{ ok: false, reason: "soft_limit", current, limit }` when at-or-
over. Callers may still proceed with insert; the spec uses this
return to compose a warning payload.

`hasFeature` was already implemented in 0020 task 03; keep
unchanged.

### Repository helpers

Add to relevant repos:

- `repos.events.countActive(workspaceId)` — count events with
  status not `archived`.
- `repos.workspaceMemberships.countActive(workspaceId)` — count
  active workspace memberships.
- `repos.guestlists.countForEvent(eventId)` — when event-mode
  guestlists exist.
- `repos.attendees.countForEvent(eventId)` — when event-mode
  attendees exist.
- `repos.partnerOrders.countForEvent(eventId)` — internal helper
  for counting event-mode partner order submissions.

For repos that don't yet exist because the underlying domain
mutation isn't shipped, scaffold the repo method with the correct
signature and a `throw new NotImplementedError(...)` body. Task 05
addresses the not-yet-existing event-mode mutations.

## Non-scope

- Per-mutation wiring (tasks 04, 05).
- `recomputeOverLimit` (task 03).
- Downgrade overrun (task 06).
- Tests (task 07).

## Implementation Notes

- All helpers are pure async functions that take a `repos` and
  return the documented shapes. They do NOT take `ctx` or perform
  permission checks; the caller mutation has already permission-
  checked.
- Calls to plan-config are cheap (in-memory `PLAN_CATALOG` lookup).
- Count queries should be SELECT COUNT(*) with the right WHERE
  clauses; cache only if profiling shows they're hot (premature
  caching forbidden).
- Soft-block return shape for `canAddAttendee` is intentionally
  the only `reason: "soft_limit"` value; all others return
  `reason: "limit"`.

## Likely Files / Modules

- `apps/api/src/modules/billing/entitlements/index.ts` (replace
  shells)
- `apps/api/src/modules/billing/entitlements/can-create-active-event.ts` (new)
- `apps/api/src/modules/billing/entitlements/can-invite-admin.ts` (new)
- `apps/api/src/modules/billing/entitlements/can-publish-event.ts` (new)
- `apps/api/src/modules/billing/entitlements/can-add-attendee.ts` (new)
- `apps/api/src/modules/billing/entitlements/can-create-guestlist.ts` (new)
- `apps/api/src/modules/billing/entitlements/can-create-order-workflow.ts` (new)
- `apps/api/src/modules/billing/entitlements/can-submit-order.ts` (new)
- `apps/api/src/db/repositories/events.ts` (add `countActive`)
- `apps/api/src/db/repositories/workspace-memberships.ts` (add `countActive`)
- Plus repo additions for any event-mode entities that exist today.

## Acceptance Criteria

- All seven helpers exist with real implementations (no throwing
  shells).
- Each helper returns the documented shape under the documented
  conditions.
- Count queries return correct results against test fixtures.
- `hasFeature` continues to work as before.

## Test Expectations

- Unit tests for each helper (covered in task 07).

## Permission / Security Notes

- Helpers do not check permissions; that's the caller's job.

## Activity Logging Notes

- N/A; helpers don't write activity.

## Handoff Notes

- Task 03 wires `recomputeOverLimit` to call these helpers.
- Tasks 04, 05 wire per-mutation enforcement.
