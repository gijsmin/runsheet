# 05. Event-mode mutation enforcement (with stubs for not-yet-existing mutations)

## Goal

Wire the remaining entitlements helpers into the event-mode
mutations that exist today. For mutations that don't yet exist
(because no event-mode spec has shipped them), document the
intended wiring pattern so future event-mode spec implementers
can drop in the helper call.

## Dependencies

- Task 02 (entitlements helpers).
- Task 03 (recompute helper).

## Scope

### Existing event-mode mutations to wire (if present in the repo)

For each mutation listed below that exists, wire the corresponding
helper with the same advisory-lock + recompute pattern as task 04.

| Mutation | Helper | Pattern |
|---|---|---|
| `createEvent` | `canCreateActiveEvent` | hard-block on over-limit; recompute after |
| `restoreEvent` (un-archive) | `canCreateActiveEvent` | hard-block — restoring above-limit must be blocked |
| `archiveEvent` | (none) | recompute after (count decreases) |
| `deleteEvent` | (none) | recompute after |
| `publishEvent` | `canPublishEvent` | aggregate hard-block — checks attendees + guestlists + partner orders for the event |
| `createGuestlist` | `canCreateGuestlist` | hard-block per-event |
| `deleteGuestlist` | (none) | recompute after |
| `createAttendee` | `canAddAttendee` | **soft-block**: insert proceeds; over_limit flag set if over |
| `importAttendees` (bulk) | `canAddAttendee` | **soft-block**: insert proceeds; warn payload returned |
| `deleteAttendee` | (none) | recompute after |
| `submitOrder` | `canSubmitOrder` | hard-block per-event |
| `deleteSubmittedOrder` | (none) | recompute after |

### Pattern for hard-block

```ts
await ctx.db.transaction(async ({ repos }) => {
  await repos.events.lockEvent(eventId); // or workspace lock if create
  const result = await canCreateGuestlist(repos, eventId);
  if (!result.ok) {
    throw new GraphQLError("Plan limit reached", {
      extensions: {
        code: "PLAN_LIMIT_EXCEEDED",
        resource: "guestlists_per_event",
        current: result.current,
        limit: result.limit,
      },
    });
  }
  // ... existing insert ...
  await repos.workspaceBilling.recomputeOverLimit(workspaceId);
});
```

### Pattern for soft-block (attendees)

```ts
await ctx.db.transaction(async ({ repos }) => {
  await repos.events.lockEvent(eventId);
  // ... existing insert ... (NOT gated by canAddAttendee)
  const result = await canAddAttendee(repos, eventId);
  await repos.workspaceBilling.recomputeOverLimit(workspaceId);
  // Return a payload that includes:
  //   { attendees: [...], warning?: { resource: "attendees_per_event", current, limit } }
});
```

The resolver maps `warning` into a non-fatal GraphQL extension or
a payload field so the dashboard can render a toast without
treating it as an error.

### Pattern for `publishEvent`

```ts
const result = await canPublishEvent(repos, eventId);
if (!result.ok) {
  throw new GraphQLError("Plan limit reached", {
    extensions: {
      code: "PLAN_LIMIT_EXCEEDED",
      violations: result.violations, // array of { resource, current, limit }
    },
  });
}
// ... existing publish flow ...
```

### Pattern for stubs (mutations not yet shipped)

For each mutation in the table above that does NOT yet exist:

- Skip in this task — there's no mutation to modify.
- The corresponding entitlement helper (task 02) is already
  available; future event-mode spec implementers wire it in when
  they ship the mutation.
- Document in the future event-mode spec's task directory README
  that plan-limit enforcement is a required step (PR review
  checklist item).

## Non-scope

- Member mutations (task 04).
- Frontend wiring (task 08).
- Tests (task 07).

## Implementation Notes

- The locking primitive may need extending. `lockWorkspaceMemberships`
  exists; for event-scoped resources, a `lockEvent(eventId)` helper
  may need adding to the events repo. Document the pattern.
- The soft-block return payload shape must be consistent across
  `createAttendee` and `importAttendees`. Define a shared
  `LimitWarning` GraphQL type.
- Helper calls run inside the same transaction as the insert. The
  recompute call is the last statement of the transaction.

## Likely Files / Modules

- `apps/api/src/modules/events/**/*.ts` (per existing mutation
  files; touch as needed)
- `apps/api/src/db/repositories/events.ts` (potentially add
  `lockEvent`)
- `apps/api/schema/events.schema.graphql` (potentially add
  `LimitWarning` type if soft-block return shape changes)

## Acceptance Criteria

- All event-mode mutations that exist today have entitlements
  wiring per the pattern table.
- Mutations not yet shipped have a documented future-wiring
  instruction (in this PR's description and / or via PR-review
  checklist).
- Hard-block mutations reject with `PLAN_LIMIT_EXCEEDED` and
  documented extensions.
- Soft-block mutations return success with a `warning` payload
  when over-limit.

## Test Expectations

- Per-mutation tests in task 07.

## Permission / Security Notes

- Existing permission checks are unchanged.

## Activity Logging Notes

- No new activity types. The existing per-mutation activity
  (from 0007, future event-mode specs) is unchanged.

## Handoff Notes

- Task 07 includes the event-day reliability smoke test.
- Future event-mode specs adopt the pattern when they ship new
  mutations.
