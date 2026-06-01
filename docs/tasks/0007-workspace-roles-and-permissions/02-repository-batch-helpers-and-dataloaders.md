# 02. Repository batch helpers and DataLoaders for role fields

## Goal

Add the repository batch helpers and per-request DataLoaders that back the
four read-only fields on `Role` from Task 01. This task also implements the
field resolvers for the SDL added by Task 01.

## Context

[0007-workspace-roles-and-permissions.md §New GraphQL read fields](../../specs/0007-workspace-roles-and-permissions.md)
calls out repository batch helpers for assignment counts. The helpers and
loaders must be scoped by active workspace context because seeded system
role ids are global and would otherwise leak counts/lists across workspaces.

- Count helpers may accept explicit `{ workspaceId, roleId }` composite keys
  or an active `workspaceId` plus role ids.
- List helpers must also accept workspace context or composite keys.

A DataLoader batches `assignedMemberCount` per `{ workspaceId, roleId }`,
not per role id alone.

## Dependencies

- 01 backend-read-fields-sdl (the SDL contract exists; this task adds the
  field resolvers that reach into the loader shape).

## Scope

- Add or extend the following repository batch helpers under
  `apps/api/src/db/repositories/`. Names may follow existing repo
  conventions, but the contract must include verified workspace context:
  - `workspaceMembershipsRepo.countByWorkspaceAndRoleKeys(keys)` — returns
    `Map<{ workspaceId, roleId }, number>` or an equivalent keyed result of
    non-removed `workspace_memberships`.
  - `workspaceInvitationsRepo.countOpenByWorkspaceAndRoleKeys(keys)` —
    returns counts for open (`accepted_at IS NULL AND revoked_at IS NULL AND
    expires_at > now()`) invitations.
  - `eventMembershipsRepo.countByWorkspaceAndRoleKeys(keys)` — returns
    event membership counts scoped to the active workspace.
  - `workspaceMembershipsRepo.listByWorkspaceAndRole({ workspaceId, roleId,
    first, after })` — paginated list backing `assignedMembers`.
  - `workspaceInvitationsRepo.listOpenByWorkspaceAndRole({ workspaceId,
    roleId, first, after })` — paginated list backing
    `assignedInvitations`.
  - `eventMembershipsRepo.listByWorkspaceAndRole({ workspaceId, roleId,
    first, after })` — paginated list backing `assignedEventMemberships`.
- Add a DataLoader file under
  `apps/api/src/core/graphql/loaders/roles.ts` (or extend the existing
  loader concern file) exposing:
  - `assignedMemberCountByWorkspaceAndRole` — batches the
    `assignedMemberCount` computation, summing the three counts above per
    `{ workspaceId, roleId }` with respect to the role's `scope`:
    - workspace-scope role: members count + invitations count.
    - event-scope role: event memberships count.
- Register the loader in
  `apps/api/src/core/graphql/loaders/index.ts` and extend the
  `DataLoaders` type accordingly.
- Add field resolvers under `apps/api/src/modules/workspaces/roles/fields/`:
  - `assigned-member-count.ts` — delegates to the composite-key DataLoader.
  - `assigned-members.ts` — paginated, active-workspace-scoped, non-empty
    only for workspace-scope roles.
  - `assigned-event-memberships.ts` — paginated, active-workspace-scoped,
    non-empty only for event-scope roles.
  - `assigned-invitations.ts` — paginated, active-workspace-scoped,
    non-empty only for workspace-scope roles, and only for active open
    invitations.
- Register the new field resolvers in the workspaces slice composer.

## Non-scope

- The paginated `assignedMembers`, `assignedEventMemberships`, and
  `assignedInvitations` field resolvers do **not** need to be
  DataLoader-batched; they are paginated and called per role detail. The
  repository list helpers are sufficient.
- New mutations or new SDL beyond Task 01.
- Activity log changes.
- Role-management resolver logic — already in 0001.

## Implementation Notes

- Per [operating-manual.md §5 / §7](../../dev/operating-manual.md),
  loaders are constructed per request and call repository batch helpers
  rather than duplicating SQL.
- Repository batch helpers must return data in input order or keyed maps.
  Missing keys return zero or empty.
- Batch helpers must never be keyed by `roleId` alone. System role ids are
  global, so every count/list helper must accept active workspace context or
  composite `{ workspaceId, roleId }` keys.
- Loader filenames follow folder-scoped conventions; do not name files
  `roles.loaders.ts`.
- The cursor-based pagination conventions must match Task 01's connection
  type expectations.
- Count helpers should leverage a single grouped SQL query per
  repository and include the active workspace in the grouping/filter. Do not
  group by role id alone.
- The list helpers must use indexes that already exist on the schema. Do
  not add new indexes in this task; if a missing index makes a list query
  slow, open a follow-up task — do not introduce a migration here.

## Likely Files / Modules

- `apps/api/src/db/repositories/workspace-memberships.repo.ts` (extend)
- `apps/api/src/db/repositories/workspace-invitations.repo.ts` (extend)
- `apps/api/src/db/repositories/event-memberships.repo.ts` (extend)
- `apps/api/src/core/graphql/loaders/roles.ts` (new or extend)
- `apps/api/src/core/graphql/loaders/index.ts` (register loaders)
- `apps/api/src/core/graphql/loaders/types.ts` (extend `DataLoaders`)
- `apps/api/src/modules/workspaces/roles/fields/*.ts` (call the loader /
  list helpers)

## Acceptance Criteria

- All three count batch helpers are exported and return correctly
  partitioned counts per `{ workspaceId, roleId }` or equivalent active
  workspace context.
- All three list helpers are exported and return cursor-paginated rows.
- `assignedMemberCountByWorkspaceAndRole` loader batches the count
  computation across the parent list resolver's results, summing the
  appropriate inputs based on the role's `scope`.
- Field resolvers added in this task reach into these loaders / list helpers
  rather than per-row SQL.
- Role field resolvers carry verified workspace context from the authorized
  `roles(workspaceId, ...)` parent query.
- `Role.assignedMemberCount`, `Role.assignedMembers`,
  `Role.assignedEventMemberships`, and `Role.assignedInvitations` are scoped
  by the active workspace.
- `pnpm --filter @runsheet/api typecheck` passes.

## Test Expectations

- Integration tests in Task 12 prove correct batching, scope-aware count
  composition, and cross-workspace isolation with a concrete,
  verifiable assertion: fetching `assignedMemberCount` for N roles
  (N ≥ 5) must issue at most three SQL statements total (one batched
  count query per source table: workspace memberships, open
  invitations, event memberships), not O(N). The assertion uses the
  SQL-query counter helper in `apps/api/test/helpers/` (shared with
  0006 Task 02; if it does not exist, that task lands it first).
- Integration tests in Task 12 must include cross-workspace system-role
  leakage coverage: the same global system role assigned in two workspaces
  must return each workspace's own count/list only.

## Permission / Security Notes

- Backend authorization is mandatory: the loaders are called only from
  resolvers that already authorized the parent `Role` through
  `workspace.roles.view`.
- Workspace isolation: every count and list helper joins through the
  role's workspace context. System roles are global, but counts and
  lists are scoped to the active workspace at the resolver layer. Helpers
  keyed by role id alone are forbidden.
- Permission checks fail closed.
- Activity metadata denylist applies indirectly (invitations expose only
  identity, role, and email — no token, no hash).
- Loaders never log raw permission arrays, role keys, or member
  identifiers ([operating-manual.md §11](../../dev/operating-manual.md)).

## Activity Logging Notes

- None. Read-only task.

## Handoff Notes

- Task 03 consumes the new fields through gql.tada documents.
- Task 12 covers DataLoader batching and isolation tests.
