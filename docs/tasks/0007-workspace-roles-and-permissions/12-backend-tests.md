# 12. Backend integration tests for role read fields

## Goal

Cover the new read-only SDL fields on `Role` (Task 01), the DataLoader
and repository batch helpers (Task 02), and the canonical `role.*`
activity metadata shape with integration tests using the existing API
test harness.

## Context

[0007-workspace-roles-and-permissions.md §Test Plan](../../specs/0007-workspace-roles-and-permissions.md)
specifies the backend test surface for the new fields, the DataLoader
batching, and the role activity rows.
[`operating-manual.md` §13](../../dev/operating-manual.md) requires
co-located tests under `apps/api/src/`, uses `*.integration.test.ts` for
DB-backed tests, and uses shared helpers under `apps/api/test/helpers/`.

## Dependencies

- 01 backend-read-fields-sdl.
- 02 repository-batch-helpers-and-dataloaders.

## Scope

- Add integration tests under
  `apps/api/src/modules/workspaces/roles/__tests__/`:
  - `Role.assignedMemberCount` returns the correct total for both scope
    categories (workspace-scope: members + open invitations;
    event-scope: event memberships).
  - `Role.assignedMembers` returns only workspace memberships for
    workspace-scope roles; empty for event-scope.
  - `Role.assignedEventMemberships` returns only event memberships for
    event-scope roles; empty for workspace-scope.
  - `Role.assignedInvitations` returns open invitations for
    workspace-scope roles; empty for event-scope.
  - Workspace isolation: assigned-*-counts and lists never include rows
    from other workspaces.
  - System roles surface assignment counts/lists scoped to the active
    workspace.
  - Cross-workspace system-role leakage: assign the same global system role
    in two workspaces and prove `Role.assignedMemberCount`,
    `Role.assignedMembers`, `Role.assignedEventMemberships`, and
    `Role.assignedInvitations` return only the active workspace's
    assignments.
- Add integration tests for role mutation activity metadata (covering
  shapes already tested by 0001 but re-asserting `scope` and the
  spec-mandated shapes):
  - `createRole` records `role.created` with
    role identity, scope, custom-role state, workspace id, name, and
    initial permission count.
  - `updateRole` records `role.updated` with `{ field: { from, to } }`
    for `name` and `description` at the top level (no `{ changes: … }`
    wrapper).
  - `updateRolePermissions` records `role.permissions_changed` with
    `{ added, removed, final_count }` and does NOT include the full
    final permission list.
  - `deleteRole` records `role.deleted` and marks the row soft-deleted —
    never hard-deletes the row.
  - `restoreRole` records `role.restored` and clears the soft-delete marker.
  - Permission set validation: unknown keys rejected, duplicates
    rejected, scope mismatch rejected, empty set on assigned role
    rejected.
  - System role mutation attempts rejected via every endpoint
    (`updateRole`, `deleteRole`, `restoreRole`,
    `updateRolePermissions`).
  - Duplicate-from-deleted-role is rejected.
- Add integration tests under
  `apps/api/src/db/repositories/__tests__/` for the new batch helpers:
  - Workspace-membership count helper keyed by `{ workspaceId, roleId }`
    returns correct counts; missing keys return zero.
  - Open-invitation count helper keyed by `{ workspaceId, roleId }`
    returns counts for open invitations only (expired / accepted / revoked
    excluded).
  - Event-membership count helper keyed by `{ workspaceId, roleId }`
    returns correct counts.
  - The corresponding list helpers paginate correctly with `(first,
    after)` and active workspace context.
- Add a DataLoader-level test (or an integration test of the resolver)
  proving that fetching `assignedMemberCount` for N roles causes O(1)
  batched queries, not O(N).

## Non-scope

- Tests for existing 0001 mutations beyond the activity metadata
  assertions called out above. Their coverage exists.
- Tests for dashboard components — owned by Task 13.

## Implementation Notes

- Use `describeWithTestApp` / `describeRepository` /
  `describeSeededRepository` per
  [operating-manual.md §13](../../dev/operating-manual.md).
- The DataLoader-batched-O(1) test can use the existing instrumentation
  hook if one is available; otherwise document the strategy in the test
  file (e.g. counting `pg_stat_statements` rows or asserting against
  the request log).
- Tests for activity metadata should inspect the JSON of the inserted
  rows and assert exact shape (including absence of forbidden keys).

## Likely Files / Modules

- `apps/api/src/modules/workspaces/roles/__tests__/assigned-fields.integration.test.ts`
- `apps/api/src/modules/workspaces/roles/__tests__/role-activity.integration.test.ts`
- `apps/api/src/db/repositories/__tests__/role-counts.integration.test.ts`
- `apps/api/src/core/graphql/loaders/__tests__/roles.integration.test.ts`

## Acceptance Criteria

- All scenarios listed above have at least one passing assertion per
  scenario.
- `pnpm --filter @runsheet/api test:integration` passes with the new
  tests when `TEST_DATABASE_URL` is set.
- Tests confirm cross-workspace isolation on each new field.
- Tests confirm system role assignment counts/lists do not leak across
  workspaces when the same global system role id is present in multiple
  workspaces.
- Tests confirm DataLoader batching when fetching from a list of roles.
- Tests confirm canonical `role.*` activity metadata shapes, including
  the absence of the full final permission list on
  `role.permissions_changed`.

## Test Expectations

- Backend integration tests as scoped above.
- No new test infrastructure files in `apps/api/test/**` unless a
  clearly reusable helper emerges.

## Permission / Security Notes

- Backend authorization is mandatory: every test asserts permission
  gates with both authorized and unauthorized callers (Owner vs.
  non-Owner; Admin read-only vs. Viewer no-access).
- Workspace isolation is enforced server-side: every cross-workspace
  test proves the new fields never leak data across workspaces.
- Permission checks fail closed: tests cover negative cases.
- Activity metadata denylist applies: assertions explicitly verify that
  representative metadata payloads contain no banned key (token, hash,
  password, secret, raw URL, storage key, cookie, authorization
  header).

## Activity Logging Notes

- Tests assert the canonical `role.*` activity rows with the shapes
  required by the spec:
  - `role.created`
  - `role.updated`
  - `role.permissions_changed` (added / removed / final_count only —
    not the full list)
  - `role.deleted`
  - `role.restored`
- Tests verify `scope` is always present in metadata.
- Tests verify the activity row commits in the same transaction as the
  state change (already enforced by
  [`operating-manual.md` §4](../../dev/operating-manual.md)).

## Handoff Notes

- Task 13 covers the dashboard side.
- If any test reveals a backend gap (e.g. an activity row leaks the
  full permission list), open a tightly-scoped follow-up task — do not
  silently widen the metadata shape in this PR.
