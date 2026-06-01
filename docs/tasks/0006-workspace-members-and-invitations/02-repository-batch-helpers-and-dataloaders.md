# 02. Repository batch helpers and DataLoaders for member fields

## Goal

Add the repository batch helpers and per-request DataLoaders that back the
three new read-only fields on `WorkspaceMember` (introduced by Task 01) so
the resolvers do not cause N+1 queries. This task also implements the field
resolvers for the SDL added by Task 01.

## Context

[0006-workspace-members-and-invitations.md §New GraphQL read fields](../../specs/0006-workspace-members-and-invitations.md)
mandates DataLoader batching for `eventAccessSummary` and `eventMemberships`
keyed on workspace membership id. The spec also calls out the explicit
repository batch helper `eventMembershipsRepo.listByWorkspaceMembershipIds(ids)`.
[`operating-manual.md` §4 / §5](../../dev/operating-manual.md) require
loaders under `src/core/graphql/loaders/<concern>.ts` that call repository
batch helpers rather than duplicating SQL.

## Dependencies

- 01 backend-read-fields-sdl (the SDL contract exists; this task adds the
  field resolvers that call into the loader shape).

## Scope

- Add or extend the following repository batch helpers under
  `apps/api/src/db/repositories/`:
  - `eventMembershipsRepo.listByWorkspaceMembershipIds(ids: string[])` —
    returns rows partitioned by workspace membership id.
  - `eventMembershipsRepo.countByWorkspaceMembershipIds(ids: string[])` —
    returns `Map<workspaceMembershipId, number>` of event_memberships rows.
  - `workspaceMembershipsRepo.findByIds(ids: string[])` if not already
    present — needed by loaders that resolve member rows.
  - `rolesRepo.findByIds(ids: string[])` — only if not already present;
    loaders may need permission arrays for `allEvents` computation.
- Add a DataLoader file under
  `apps/api/src/core/graphql/loaders/memberships.ts` (or extend the existing
  loader concern file) exposing:
  - `eventAccessSummaryByMembershipId` — batch computes
    `{ allEvents, specificEventCount }` per workspace membership id.
  - `eventMembershipsByMembershipId` — batch returns the per-membership list
    of `event_memberships` rows.
- Register the loaders in `apps/api/src/core/graphql/loaders/index.ts`.
- Add field resolvers for `WorkspaceMember.eventAccessSummary`,
  `WorkspaceMember.eventMemberships`, and `WorkspaceMember.activity` under
  `apps/api/src/modules/workspaces/members/` or the existing members
  concern folder, and register them in the workspaces slice composer.
- The `allEvents` computation joins the workspace membership's role to its
  `permissions` JSONB array, and is true when the array contains any
  operational event permission key (a module-local constant landed here).
  Implement the join in the loader's batch function, calling existing repo
  helpers rather than duplicating SQL.
- `WorkspaceMember.activity` resolves a cursor-based connection. Default
  page size: 25. Newest-first ordering. The resolver enforces the spec's
  inclusion rule and per-record activity-view permission rather than
  over-fetching and relying on the client to filter.

## Non-scope

- New activity root queries or broad workspace activity feeds. The only
  activity read contract for MVP is `WorkspaceMember.activity` for active
  members.
- New mutations. The spec is explicit: no new mutations or migrations.
- New tables, columns, or indexes.
- Repository methods unrelated to the new loaders (e.g. invitation list
  helpers used by the existing `workspaceInvitations` resolver).

## Implementation Notes

- Per [operating-manual.md §5 / §7](../../dev/operating-manual.md), loaders
  are constructed per request inside `createGraphQLContext`. Batch functions
  call `deps.repos.<x>.<batchMethod>(args)` and never call `getDb()` or a
  global `db`.
- Per [operating-manual.md §7](../../dev/operating-manual.md), repository
  methods follow the existing arrow-factory style: `export const
  createEventMembershipsRepository = (db: DbClient) => ({ ... })` and the
  type is `ReturnType<typeof create…Repository>`. No password hashing or
  request orchestration.
- Repository batch helpers must return data in input order so the loader can
  index it without re-sorting. If a join lacks rows for some keys, return an
  empty list (`[]`) or `0` for those keys — never `null` from a batched
  loader function.
- Loader naming follows the existing convention in
  `core/graphql/loaders/`; do not use dotted filenames like
  `memberships.loaders.ts`.
- The DataLoader memo cache must not survive across requests
  ([operating-manual.md §5](../../dev/operating-manual.md)). Confirm against
  the existing loader construction site.

## Likely Files / Modules

- `apps/api/src/db/repositories/event-memberships.repo.ts` (extend)
- `apps/api/src/db/repositories/workspace-memberships.repo.ts` (extend if
  needed)
- `apps/api/src/db/repositories/roles.repo.ts` (extend if needed)
- `apps/api/src/core/graphql/loaders/memberships.ts` (new or extend)
- `apps/api/src/core/graphql/loaders/index.ts` (register new loaders)
- `apps/api/src/core/graphql/loaders/types.ts` (extend `DataLoaders` type)
- `apps/api/src/modules/workspaces/members/fields/event-access-summary.ts`
  (call the loader)
- `apps/api/src/modules/workspaces/members/fields/event-memberships.ts`
  (call the loader)
- `apps/api/src/modules/workspaces/members/fields/activity.ts`
  (field resolver enforcing the inclusion rule)
- `apps/api/src/modules/workspaces/members/constants.ts` — module-local
  list of operational event permission keys driving `allEvents`
- `apps/api/src/modules/workspaces/resolvers.ts` — register new field
  resolvers in the workspaces slice.

## Acceptance Criteria

- `eventMembershipsRepo.listByWorkspaceMembershipIds` and
  `eventMembershipsRepo.countByWorkspaceMembershipIds` are exported batch
  helpers returning correctly partitioned rows / counts.
- `eventAccessSummaryByMembershipId` loader batches the `allEvents` + count
  computation across the parent list resolver's results.
- `eventMembershipsByMembershipId` loader batches per-membership list reads.
- Field resolvers added in this task reach into these loaders rather than
  per-row SQL.
- `WorkspaceMember.activity` returns only rows that satisfy the approved
  inclusion rule and per-record activity-view permission gate.
- Workspace isolation is enforced server-side: every batch helper accepts
  ids derived from authorized membership rows and never returns rows from
  other workspaces.
- `pnpm --filter @runsheet/api typecheck` passes.
- Integration tests in Task 11 prove the loader batching and isolation
  guarantees with a concrete, verifiable assertion: fetching
  `eventAccessSummary` or `eventMemberships` for N members (N ≥ 5) must
  issue at most two SQL statements per field (one batched count query +
  one batched list query for `eventMemberships`; one batched join for
  `eventAccessSummary`). The assertion uses the SQL-query counter
  helper already in `apps/api/test/helpers/` if one exists; otherwise
  Task 02 lands a small `query-counter.ts` helper there as part of this
  PR.

## Test Expectations

- Lightweight unit tests for repository helpers in
  `apps/api/src/db/repositories/__tests__/event-memberships.test.ts` only if
  the helper can be exercised without a real DB. Otherwise rely on
  integration tests in Task 11.
- Integration tests in Task 11 prove correct batching and cross-workspace
  isolation.
- `pnpm --filter @runsheet/api typecheck` must pass.

## Permission / Security Notes

- Backend authorization is mandatory: the loaders are called only from
  resolvers that already authorized the parent `WorkspaceMember` via
  `workspace.members.view`.
- Workspace isolation: every batch helper joins through a verified workspace
  membership; never trust ids from the client.
- Permission checks fail closed.
- Loaders never log raw permission arrays, role keys, or member identifiers
  ([operating-manual.md §11](../../dev/operating-manual.md)).

## Activity Logging Notes

- None. This task is read-only.

## Handoff Notes

- Task 03 consumes the new fields through gql.tada documents.
- Task 11 covers DataLoader batching and isolation tests.
