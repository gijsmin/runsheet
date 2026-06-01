# 01. Backend read-only SDL fields on Role

## Goal

Add the four read-only SDL fields on `Role` introduced by 0007:
`assignedMemberCount`, `assignedMembers`, `assignedEventMemberships`, and
`assignedInvitations`. This task is SDL/codegen-only: it defines the
GraphQL contract and runs the repo's existing generation/type commands if
required. Resolver business logic, repository helpers, and DataLoaders are
owned by Task 02. No new mutations, tables, or migrations are added.

## Context

[0007-workspace-roles-and-permissions.md §New GraphQL read fields](../../specs/0007-workspace-roles-and-permissions.md)
specifies:

- `Role.assignedMemberCount: Int!` — total assignment count. For
  workspace-scope roles: count of non-removed `workspace_memberships`
  referencing the role plus count of active (`accepted_at IS NULL AND
  revoked_at IS NULL AND expires_at > now()`) `workspace_invitations`
  referencing the role. For event-scope roles: count of
  `event_memberships` rows referencing the role.
- `Role.assignedMembers(after, first): WorkspaceMemberConnection!` —
  non-empty only for workspace-scope roles. Paginated.
- `Role.assignedEventMemberships(after, first): EventMembershipConnection!`
  — non-empty only for event-scope roles. Paginated.
- `Role.assignedInvitations(after, first): WorkspaceInvitationConnection!`
  — open pending invitations for workspace-scope roles. Empty for
  event-scope roles.

## Dependencies

- 0001 core foundation: every underlying table (`roles`,
  `workspace_memberships`, `workspace_invitations`, `event_memberships`)
  and the existing `roles` / `permissionCatalog` queries plus the
  role-management mutations.

## Scope

- Add SDL under `apps/api/schema/workspace.schema.graphql` (or wherever
  the `Role` type currently lives) for the four new fields, plus the
  connection types if not already defined:
  - `WorkspaceMemberConnection` / `WorkspaceMemberEdge`
  - `EventMembershipConnection` / `EventMembershipEdge`
  - `WorkspaceInvitationConnection` / `WorkspaceInvitationEdge`
  Confirm against the existing SDL before duplicating connection types.
- Run the repo's existing GraphQL/type generation command if adding SDL
  requires generated artifacts. Do not hand-edit generated GraphQL/type
  files.
- Document the resolver contract Task 02 must satisfy for
  `Role.assignedMemberCount`, `Role.assignedMembers`,
  `Role.assignedEventMemberships`, and `Role.assignedInvitations`; do not
  implement resolver business logic in this task.

## Non-scope

- Field resolver business logic, DataLoader implementations, repository
  batch helpers, and per-request loader construction — owned by Task 02.
- New persisted columns or migrations. The spec is explicit there are
  none.
- The existing `roles(workspaceId, scope, includeDeleted)` query — keep as
  is.
- The `permissionCatalog` query — keep as is.
- Role-management mutations — already owned by 0001.

## Implementation Notes

- Per [operating-manual.md §5](../../dev/operating-manual.md), Task 02
  should implement one resolver per file. Slice composer uses
  `satisfies Pick<...>`. Task 01 only prepares the SDL contract those
  resolvers will implement.
- Pagination uses cursor-based connections. Use the existing connection
  conventions from `core/graphql/` if available; otherwise define them
  consistently with how 0006 / 0001 cursor pagination is implemented.
- For `assignedMembers` on a workspace-scope role: include only
  non-removed `workspace_memberships` referencing the role. Sort by name
  (alphabetical) for stable pagination.
- For `assignedEventMemberships` on an event-scope role: include only
  rows referencing the role. Sort by event name + member name for stable
  pagination.
- For `assignedInvitations` on a workspace-scope role: include only
  active (open and unexpired) invitations referencing the role. Sort by
  invited_at descending for stable pagination.
- For non-applicable scope (e.g. `assignedMembers` on an event-scope
  role), return an empty connection deterministically. The spec mandates
  this behavior so consumers can safely query both fields without scope
  checking.
- Field resolver contract for Task 02: resolvers must carry verified
  workspace context from the authorized `roles(workspaceId, ...)` parent
  query. For custom roles, the workspace context comes from the role's
  workspace ownership. For system roles, the workspace context must come
  from the GraphQL parent resolver chain (the active workspace resolved by
  `workspace.roles.view` upstream), never from the global role row. System
  roles are global, but `Role.assignedMemberCount`,
  `Role.assignedMembers`, `Role.assignedEventMemberships`, and
  `Role.assignedInvitations` must be scoped to the active workspace.

## Likely Files / Modules

- `apps/api/schema/workspace.schema.graphql` — add SDL.
- Generated GraphQL/type artifacts, if the repo's codegen produces them
  from SDL. Do not hand-edit these files.

## Acceptance Criteria

- SDL exposes `Role.assignedMemberCount: Int!`,
  `Role.assignedMembers(after, first): WorkspaceMemberConnection!`,
  `Role.assignedEventMemberships(after, first): EventMembershipConnection!`,
  and `Role.assignedInvitations(after, first): WorkspaceInvitationConnection!`.
- No resolver business logic, repository helpers, or DataLoaders are added
  in this task.
- The resolver contract states that scope-mismatched fields return empty
  connections deterministically; Task 02 implements that behavior.
- `pnpm codegen` and `pnpm --filter @runsheet/api typecheck` pass.
- No new persisted columns or migrations are added.

## Test Expectations

- Integration tests for the new fields live in Task 12 after Task 02 adds
  resolvers and loaders.

## Permission / Security Notes

- Backend authorization is mandatory for the resolvers Task 02 implements:
  the parent `Role` must be authorized through `workspace.roles.view` (the
  existing `roles` query applies this gate). Field reads must not bypass it.
- Workspace isolation must be enforced server-side by Task 02: every read
  joins through verified workspace context. Custom roles do not leak across
  workspaces; system roles are global but the assignment counts/lists are
  scoped to the active workspace by the field resolver.
- Permission checks fail closed.
- Activity metadata denylist applies to anything surfaced indirectly
  through pending invitations — the resolver projects only the invitation
  identity, role, and email (no token, no token hash).
- Frontend permission guards are convenience only.

## Activity Logging Notes

- This task is read-only. No new activity types are introduced.
- The role surface continues to consume the existing canonical `role.*`
  activity types: `role.created`, `role.updated`,
  `role.permissions_changed`, `role.deleted`, `role.restored`.

## Handoff Notes

- Task 02 implements the repository helpers, DataLoaders, and field
  resolvers for the SDL added here.
- Task 03 wires the dashboard to read these fields.
- Task 12 covers the backend integration tests.
