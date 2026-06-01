# 02. Backend update-event regression tests

## Spec Section

[0025 §Validation Rules](../../specs/0025-event-settings-and-memberships.md),
§Activity Log, §Permissions, §Test Plan.

## Objective

Add or confirm backend regression coverage for surfaced `description` and
`location` fields, date invariants, membership invariants, and any hardening from
Task 01.

## Context

The spec says no backend change is expected, but General now exposes fields and
flows users will rely on. Regression tests should pin existing backend behavior
so the dashboard is not the only line of defense.

## Dependencies

- Task 00.
- Task 01.

## Files Likely Affected

- `apps/api/src/modules/events/resolvers.integration.test.ts`
- `apps/api/src/modules/events/dates/resolvers.integration.test.ts`
- `apps/api/src/modules/events/memberships/resolvers.integration.test.ts`
- `apps/api/src/modules/events/slug.integration.test.ts`
- `apps/api/src/core/permissions/stacked-roles.integration.test.ts`
- Shared test helpers under `apps/api/test/helpers/**` only if an existing helper
  needs a narrow extension.

## Concrete Implementation Steps

- Add `updateEvent` integration coverage for:
  - updating `description` and `location`;
  - clearing each field to `null`;
  - max-length rejection for description and location;
  - activity metadata containing field deltas for description/location;
  - archived/deleted event rejection;
  - permission denial according to approved Task 00/01 behavior.
- Keep whitespace-only to `null` normalization in dashboard autosave helper
  tests; backend tests cover explicit `null` persistence.
- Confirm date tests cover:
  - overlap rejection;
  - adjacent half-open windows allowed;
  - last-date removal policy;
  - archived/deleted event rejection;
  - Show day (`isShowDay`) update.
- Confirm membership tests cover:
  - active workspace member only;
  - same workspace only;
  - role `scope = 'event'`;
  - duplicate rejection;
  - grant/revoke permissions;
  - hardening decisions from Task 01.
- Add workspace-isolation coverage for `eventMemberships` with:
  - a foreign-workspace `eventId`;
  - a foreign-workspace `memberId`;
  - combined `eventId` + `memberId` filters;
  - repository-level `workspaceId` filtering, if the repository signature changes.
- Add direct and invitation event-grant escalation coverage according to Task 01.
- Add self-lockout, archived membership mutation denial, option-query
  authorization, revoke metadata, and no-loader permission fallback tests for
  the Task 01 hardening paths.
- Keep tests co-located with backend owners.

## Acceptance Criteria

- Backend tests prove the new visible fields persist and clear correctly.
- Activity metadata for description/location is verified and contains no
  disallowed secrets or storage data.
- `event.membership_revoked` metadata is verified to include safe member/event/role
  identifiers if Task 01 changes activity metadata.
- Permission, workspace-isolation, archived/deleted, duplicate, overlap, and
  last-date negative paths are covered or explicitly cited as already covered.
- No production source changes are made unless needed to satisfy Task 01 or fix a
  test-proven bug.

## Testing Requirements

- Run targeted API integration tests for events.
- Run `pnpm test:integration` if the backend surface changed.
- Run `pnpm typecheck` after any backend or generated type changes.
- Use package-level targeted commands where practical, for example
  `pnpm --filter @runsheet/api test:integration -- src/modules/events/memberships/resolvers.integration.test.ts`.

## Risks / Edge Cases

- Activity deltas for long descriptions may be large; tests should assert shape,
  not overfit full free-text snapshots unless needed.
- Task 01 changes authorization; update older expectations to the approved
  dual-key General policy and manager-only membership visibility.

## Permission Keys Touched

- `event.update`
- `event.settings.manage`
- `event.members.manage`
- `event.view`

## Activity Log Entries

- `event.updated`
- `event.date_created`
- `event.date_updated`
- `event.date_removed`
- `event.membership_granted`
- `event.membership_revoked`

## Handoff Notes

This task may be implemented before dashboard work so security regressions are
caught before UI affordances are added.
