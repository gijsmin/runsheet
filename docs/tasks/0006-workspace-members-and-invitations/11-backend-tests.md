# 11. Backend integration tests for member read fields

## Goal

Cover the new read-only SDL fields (Task 01), the DataLoader and repository
batch helpers (Task 02), and the member activity inclusion rule with
integration tests using the existing API test harness.

## Context

[0006-workspace-members-and-invitations.md §Test Plan](../../specs/0006-workspace-members-and-invitations.md)
spells out the backend test surface for the new fields and the inclusion
rule. Existing 0001 tests already cover the mutation surface; this task
focuses on the read additions.
[`operating-manual.md` §13](../../dev/operating-manual.md) requires
co-located tests under `apps/api/src/`, uses `*.integration.test.ts` for
DB-backed tests, and uses shared helpers under `apps/api/test/helpers/`.

## Dependencies

- 01 backend-read-fields-sdl.
- 02 repository-batch-helpers-and-dataloaders.

## Scope

- Add integration tests under
  `apps/api/src/modules/workspaces/members/__tests__/` (or the existing
  members concern folder) covering:
  - `WorkspaceMember.eventAccessSummary` returns `allEvents = true` for
    Owner and Admin (which hold workspace-wide event permissions in MVP).
    Returns `allEvents = false` and a correct `specificEventCount` for
    other roles.
  - `WorkspaceMember.eventMemberships` returns only memberships for the
    target workspace membership; isolation verified across workspaces.
  - `WorkspaceMember.activity` returns rows that satisfy the spec's
    inclusion rule:
    - Activity authored by the member's user (actor) appears.
    - Activity that targeted the member's workspace membership appears.
    - Activity that targets a `workspace_invitation` whose `metadata.email`
      matches the member's user email appears.
    - Activity in a different workspace does NOT appear.
    - Activity for a row the viewer cannot see by per-record permission
      does NOT appear.
  - Activity rows surfaced through `WorkspaceMember.activity` never expose
    raw tokens, token hashes, raw URLs, storage keys, passwords, or
    secrets in the connection's metadata projection (assert by inspecting
    the metadata JSON of representative rows).
  - The merged list path (concurrent `workspaceMembers` ACTIVE +
    `workspaceInvitations` open) returns scoped data under
    `workspace.members.view`.
- Add integration tests under
  `apps/api/src/db/repositories/__tests__/` (or extend existing
  repository test files) covering:
  - `eventMembershipsRepo.listByWorkspaceMembershipIds(ids)` returns
    correctly partitioned rows in input order.
  - `eventMembershipsRepo.countByWorkspaceMembershipIds(ids)` returns
    correct counts per id; missing ids return zero.
- Add a DataLoader-level test (or an integration test of the resolver)
  proving that fetching `eventAccessSummary` and `eventMemberships` for
  N members (N ≥ 5) issues at most two SQL statements per field, not
  O(N). Use the SQL-query counter helper in `apps/api/test/helpers/`
  (landed by 0006 Task 02 if not already present).
- Add an integration test for the resend (revoke-and-resend) activity
  write order: inviting an email that already has an active invitation
  records `workspace.invitation_revoked` with reason
  `superseded_by_resend` **then** `workspace.member_invited`, in that
  order, in the same logical request. This covers spec acceptance
  criterion 6 from the resend path; 0001's existing mutation tests
  cover each mutation in isolation but not the paired write order.

## Non-scope

- Tests for existing 0001 mutations. Their coverage already exists.
- New mutations or new SDL — not part of 0006.
- Dashboard tests — owned by Task 12.

## Implementation Notes

- Use `describeWithTestApp` / `describeRepository` / `describeSeededRepository`
  per [operating-manual.md §13](../../dev/operating-manual.md). Do not
  hand-roll DB setup.
- The DataLoader-batched-O(1) test can be expressed by counting SQL queries
  through an existing instrumentation hook if available; otherwise assert
  via timing or by inspecting the request log. Document the assertion
  strategy in the test file.
- Activity inclusion rule tests should construct activity rows directly via
  the test helper or via real mutation invocations, then call
  `WorkspaceMember.activity` and assert the resulting set.
- Avoid testing only that Drizzle/Postgres works
  ([operating-manual.md §13](../../dev/operating-manual.md)). Test
  meaningful behavior: inclusion, isolation, batching.

## Likely Files / Modules

- `apps/api/src/modules/workspaces/members/__tests__/event-access-summary.integration.test.ts`
- `apps/api/src/modules/workspaces/members/__tests__/event-memberships.integration.test.ts`
- `apps/api/src/modules/workspaces/members/__tests__/activity.integration.test.ts`
- `apps/api/src/db/repositories/__tests__/event-memberships.integration.test.ts`
- `apps/api/src/core/graphql/loaders/__tests__/memberships.integration.test.ts`

## Acceptance Criteria

- All scenarios listed above have at least one passing assertion per
  scenario.
- `pnpm --filter @runsheet/api test:integration` passes with the new
  tests when `TEST_DATABASE_URL` is set.
- Tests confirm cross-workspace isolation on each new field.
- Tests confirm the activity inclusion rule with both inclusion and
  exclusion cases.
- Tests confirm the DataLoader batches queries when fetching from a list
  of members.

## Test Expectations

- Backend integration tests as scoped above.
- No new test infrastructure files in `apps/api/test/**` unless a clearly
  reusable helper emerges.

## Permission / Security Notes

- Backend authorization is mandatory: every test asserts permission gates
  with both authorized and unauthorized callers.
- Workspace isolation is enforced server-side: every cross-workspace test
  proves the new fields never leak data across workspaces.
- Permission checks fail closed: tests cover negative cases.
- Activity metadata denylist applies: assertions explicitly verify that
  representative metadata payloads contain no banned key.

## Activity Logging Notes

- Read-only tests. No new activity rows are written by this task.
- Tests may construct activity rows through real mutations to drive
  inclusion-rule scenarios.

## Handoff Notes

- Task 12 covers the dashboard side.
- If any test reveals a backend gap (e.g. the activity inclusion rule
  surfaces a row that should be hidden), open a tightly-scoped follow-up
  task — do not silently widen the rule in this PR.
