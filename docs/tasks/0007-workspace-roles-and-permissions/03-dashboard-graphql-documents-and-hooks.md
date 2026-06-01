# 03. Dashboard GraphQL documents and hooks

## Goal

Add the handwritten gql.tada documents and React hooks the roles surface
consumes. All write paths reuse existing 0001 mutations. The only net-new
SDL fields are read-only and were added by Tasks 01–02.

## Context

[0007-workspace-roles-and-permissions.md §Dashboard GraphQL documents](../../specs/0007-workspace-roles-and-permissions.md)
enumerates the fragments, queries, and mutation wrappers the dashboard needs.
[`operating-manual.md` §9](../../dev/operating-manual.md) requires
handwritten gql.tada documents under `apps/dashboard/src/graphql/`, hooks
under `apps/dashboard/src/modules/<domain>/api/`, and components that
import hooks only.

## Dependencies

- 01 backend-read-fields-sdl and 02 repository-batch-helpers-and-dataloaders.
- 0001 core foundation mutations: `createRole`, `updateRole`,
  `updateRolePermissions`, `deleteRole`, `restoreRole`,
  `updateWorkspaceMemberRole`, `grantEventMembership`.

## Scope

- Add fragments under `apps/dashboard/src/graphql/fragments/`:
  - `role-row.ts` — list row shape (id, name, scope, isSystem,
    description, `assignedMemberCount`, permission count).
  - `role-detail.ts` — drawer shape including `permissions` (array of
    catalog keys), `assignedMemberCount`, `updatedAt`, `isDeleted`.
  - `permission.ts` — `{ key, label, description, category }` per the
    catalog.
- Add queries under `apps/dashboard/src/graphql/queries/`:
  - `roles.ts` — wraps the existing
    `roles(workspaceId, scope?, includeDeleted?)` query. The dashboard
    fires it once per active scope tab and selects enough fields for the
    list and role detail drawer.
  - Do **not** add a new root `role(id)` query unless a future spec update
    explicitly approves it. Use `Query.roles(workspaceId, scope,
    includeDeleted)` and select the active role client-side for the detail
    drawer. If the approved `roles` query cannot provide required detail
    fields, treat that as a spec blocker rather than inventing a root query.
  - `permission-catalog.ts` — wraps the existing `permissionCatalog`
    query.
  - `role-assigned-members.ts` — paginated `Role.assignedMembers`.
  - `role-assigned-event-memberships.ts` — paginated
    `Role.assignedEventMemberships`.
  - `role-assigned-invitations.ts` — paginated
    `Role.assignedInvitations`.
- Add mutation wrappers under `apps/dashboard/src/graphql/mutations/`:
  - `create-role.ts`
  - `update-role.ts`
  - `update-role-permissions.ts`
  - `delete-role.ts`
  - `restore-role.ts`
- Add hooks under `apps/dashboard/src/modules/workspaces/roles/api/`:
  - `use-roles.ts` — fetches roles for the active workspace and scope.
  - `use-role-detail-from-roles.ts` — selects the active drawer role
    client-side from the authorized roles list data.
  - `use-permission-catalog.ts` — catalog with light caching (single
    fetch per session is sufficient; the catalog is static per
    deployment).
  - `use-role-assigned-members.ts`,
    `use-role-assigned-event-memberships.ts`,
    `use-role-assigned-invitations.ts` — paginated.
  - `use-create-role.ts`
  - `use-update-role.ts`
  - `use-update-role-permissions.ts`
  - `use-delete-role.ts`
  - `use-restore-role.ts`
- Reuse 0006's `use-update-workspace-member-role.ts` and
  `use-grant-event-membership.ts` from the Assign user sub-dialog
  (Task 09); do not duplicate them here.

## Non-scope

- New server SDL or resolver work.
- UI work — Tasks 04–10.
- Reimplementing the workspace-shell query from 0002.
- Reimplementing 0006's member-mutation hooks.

## Implementation Notes

- Per [operating-manual.md §9](../../dev/operating-manual.md): queries
  that reference fragments from other files **must** pass them in the
  document's second argument array.
- Mutation hooks expose typed `mutate({ ... })` and return mapped error
  codes per the spec's `roles.errors.*` mapping:
  - `role_name_taken` → field error on name
  - `role_name_invalid` → field error on name
  - `role_description_too_long` → field error on description
  - `role_permission_key_unknown` / `role_permission_key_duplicate` /
    `role_permission_key_wrong_scope` → inline toggle warning + form-level
    toast
  - `role_permissions_empty_with_assignments` → form-level toast
  - `role_in_use` (on delete) → handled by the dedicated rejection dialog
    in Task 10
  - `role_name_conflict_on_restore` → form-level toast
  - system-role mutation rejection → silent (UI gates should prevent this);
    maps to generic toast as defense in depth
  - `permission_denied` → destructive toast
- The catalog is static per deployment — `usePermissionCatalog` may use
  a long-lived urql cache scope to avoid repeated fetches. Do not invent
  a new caching layer.
- For paginated assigned-users queries, expose `loadMore()` and
  `hasNextPage`.
- Role assigned-list fields are queried from the selected role object only
  after the roles list/detail operation includes the read-only fields from
  Tasks 01–02. Do not introduce separate root queries for role detail.
- If dashboard GraphQL documents require generated artifacts, run the repo's
  existing codegen command. Do not hand-edit generated GraphQL/type files.

## Likely Files / Modules

- `apps/dashboard/src/graphql/fragments/role-row.ts`
- `apps/dashboard/src/graphql/fragments/role-detail.ts`
- `apps/dashboard/src/graphql/fragments/permission.ts`
- `apps/dashboard/src/graphql/queries/{roles,permission-catalog,role-assigned-members,role-assigned-event-memberships,role-assigned-invitations}.ts`
- `apps/dashboard/src/graphql/mutations/{create-role,update-role,update-role-permissions,delete-role,restore-role}.ts`
- `apps/dashboard/src/modules/workspaces/roles/api/use-*.ts`

## Acceptance Criteria

- All fragments, queries, mutations, and hooks listed above exist and
  compile with `pnpm codegen` + `pnpm typecheck` clean.
- Hooks return typed inputs/outputs and surface mapped error codes per
  spec.
- The roles list hook supports `scope` filtering; the role detail hook
  surfaces assigned counts by selecting the active role from
  `Query.roles(...)` results.
- No new SDL surface is introduced.
- No new root `role(id)` query is introduced.
- No components import documents directly.
- The Assign user sub-dialog (Task 09) reuses 0006's hooks; this task
  does not duplicate them.

## Test Expectations

- Optional Vitest `*.test.ts` unit tests for error mappers, co-located
  beside each helper (e.g.
  `apps/dashboard/src/modules/workspaces/roles/lib/<helper>.test.ts`).
- Per [operating-manual.md §13](../../dev/operating-manual.md) and
  [`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), the
  dashboard test surface is Vitest unit tests over pure helpers only;
  no `*.test.tsx`, React Testing Library, jsdom, route integration
  tests, or MSW. Task 13 covers the extracted error mappers and other
  pure logic helpers.
- `pnpm --filter @runsheet/dashboard typecheck` must pass.

## Permission / Security Notes

- Backend authorization is mandatory: every mutation is permission-checked
  server-side by 0001. The frontend permission read from
  `Workspace.permissions` is convenience only.
- Workspace isolation is enforced server-side.
- Permission checks fail closed.
- Activity metadata denylist applies to anything surfaced indirectly
  through the assigned-invitations field. Hooks expose only what the
  surface renders.
- Hooks never log mutation variables or role identifiers
  ([operating-manual.md §11](../../dev/operating-manual.md)).

## Activity Logging Notes

- All `role.*` activity rows are written server-side by the existing
  mutations:
  - `role.created`
  - `role.updated`
  - `role.permissions_changed`
  - `role.deleted`
  - `role.restored`
- All entries include `scope` in metadata so feeds can distinguish
  workspace from event role activity.
- The dashboard does not write activity directly.

## Handoff Notes

- Tasks 04–10 consume these hooks; do not modify the document shapes
  after 04 begins without updating downstream consumers.
- Task 09 reuses 0006's member-mutation hooks for Assign user.
- Task 12 verifies the backend wiring; Task 13 verifies the dashboard
  behavior.
