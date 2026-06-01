# 03. Dashboard GraphQL documents and hooks

## Goal

Add the handwritten gql.tada documents and React hooks the members surface
consumes. All write paths reuse existing 0001 mutations. The only net-new
SDL fields are read-only and were added by Tasks 01–02.

## Context

[0006-workspace-members-and-invitations.md §Dashboard GraphQL documents](../../specs/0006-workspace-members-and-invitations.md)
enumerates the fragments, queries, and mutation wrappers the dashboard needs.
[`operating-manual.md` §9](../../dev/operating-manual.md) requires
handwritten gql.tada documents under `apps/dashboard/src/graphql/`, hooks
under `apps/dashboard/src/modules/<domain>/api/`, and components that import
hooks only.

## Dependencies

- 01 backend-read-fields-sdl and 02 repository-batch-helpers-and-dataloaders
  (the new SDL fields exist server-side).
- 0001 core foundation mutations: `inviteWorkspaceMember`,
  `revokeWorkspaceInvitation`, `updateWorkspaceMemberRole`,
  `removeWorkspaceMember`, `grantEventMembership`,
  `revokeEventMembership`.

## Scope

- Add fragments under `apps/dashboard/src/graphql/fragments/`:
  - `member-row.ts` — list row shape (id, user identity, role summary,
    `eventAccessSummary`, status).
  - `member-detail.ts` — drawer Details tab shape including
    `eventMemberships`.
  - `invitation-row.ts` — list row shape for pending invitations.
  - `event-membership-row.ts` — per-event row inside the drawer.
- Add queries under `apps/dashboard/src/graphql/queries/`:
  - `workspace-members.ts` — wraps `workspaceMembers(workspaceId, status:
    [ACTIVE])`.
  - `workspace-invitations.ts` — wraps `workspaceInvitations(workspaceId,
    includeAccepted: false, includeRevoked: false)`.
  - `workspace-role-options.ts` — minimal workspace-scope role options for
    filters, invite role select, and role-change select. 0006 introduces
    this shared-enough hook because the members/invitations surface needs
    it; 0007 can later reuse or extend it for the full roles management
    surface.
  - `workspace-member-activity.ts` — paginated activity feed for active
    members via `WorkspaceMember.activity(first, after)`.
- Do **not** add a new root `workspaceMember(id)` query unless a future spec
  update explicitly approves it. The approved strategy for direct-linked
  member detail routes is to fetch the authorized members/invitations lists
  and resolve the selected row client-side, using read-only fields available
  through existing authorized roots. If this proves insufficient for detail
  data, treat that as a spec blocker rather than inventing a root detail
  query in this task.
- Add mutation wrappers under `apps/dashboard/src/graphql/mutations/`:
  - `invite-workspace-member.ts`
  - `revoke-workspace-invitation.ts`
  - `update-workspace-member-role.ts`
  - `remove-workspace-member.ts`
  - `grant-event-membership.ts`
  - `revoke-event-membership.ts`
- Add hooks under
  `apps/dashboard/src/modules/workspaces/members/api/` and
  `apps/dashboard/src/modules/workspaces/invitations/api/`:
  - `use-workspace-members.ts` — fetches active members.
  - `use-workspace-invitations.ts` — fetches open invitations.
  - `use-workspace-role-options.ts` — fetches minimal workspace-scope role
    options for filters and selects. Locate it wherever existing module
    conventions put shared workspace roles API hooks, but make 0006 the
    introducing task so it does not depend on 0007.
  - `use-workspace-member-detail-row.ts` — client-side lookup over the
    already-authorized list data for the active or pending row selected by
    the child route.
  - `use-workspace-member-activity.ts` — paginated activity feed for active
    members only.
    Error mapping: transport failure → in-drawer `AlertMessage` with
    retry; `permission_denied` → in-drawer `AlertMessage` with the
    localized "You don't have permission to view this activity feed."
    copy keyed under `members.errors.permissionDenied`; unknown →
    generic destructive toast.
  - `use-invite-workspace-member.ts` — wraps the mutation, surfaces
    revoke-and-resend semantics by always returning the new pending
    invitation row.
  - `use-revoke-workspace-invitation.ts`
  - `use-update-workspace-member-role.ts` — error mapper for
    `role_invalid_scope`, `role_deleted`, `last_owner_protected`,
    `owner_target_protected`, `permission_denied`.
  - `use-remove-workspace-member.ts`
  - `use-grant-event-membership.ts`
  - `use-revoke-event-membership.ts`

## Non-scope

- New server SDL or resolver work. The spec is explicit there are no new
  mutations.
- Adding a server-side unified-connection union over members + invitations.
  The dashboard merges client-side.
- UI work — owned by Tasks 04–09.
- Reimplementing the workspace-shell query from 0002. Reuse the existing
  workspace fragment for the workspace boundary.

## Implementation Notes

- Per [operating-manual.md §9](../../dev/operating-manual.md): queries that
  reference fragments from other files **must** pass them in the document's
  second argument array.
- Mutation hooks expose typed `mutate({ ... })` and return mapped error
  codes; the error map is local to the hook file.
- For the unified members + invitations query path, do **not** introduce a
  single combined query. Fire `workspace-members` and
  `workspace-invitations` concurrently in the list page hook
  (Task 04 builds the merge) and consume them in parallel.
- Pagination: the spec recommends a cap of ~200 active members and ~200
  pending invitations on the list query. Document this cap in the hook
  rather than introducing cursor pagination on the list (member activity
  uses cursor pagination via `WorkspaceMember.activity`).
- Activity feed pagination uses `first`/`after`; default `first: 25` per
  spec. Expose `pageInfo.hasNextPage` and `endCursor`.
- Pending invitation rows do not have a full Activity tab in MVP because the
  approved backend contract exposes `WorkspaceMember.activity`, not
  `WorkspaceInvitation.activity`. Do not invent a broad activity query or
  use broad workspace activity plus client-side filtering as a security
  boundary.
- If dashboard GraphQL documents require generated artifacts, run the repo's
  existing codegen command. Do not hand-edit generated GraphQL/type files.

## Likely Files / Modules

- `apps/dashboard/src/graphql/fragments/member-row.ts`
- `apps/dashboard/src/graphql/fragments/member-detail.ts`
- `apps/dashboard/src/graphql/fragments/invitation-row.ts`
- `apps/dashboard/src/graphql/fragments/event-membership-row.ts`
- `apps/dashboard/src/graphql/queries/workspace-members.ts`
- `apps/dashboard/src/graphql/queries/workspace-invitations.ts`
- `apps/dashboard/src/graphql/queries/workspace-role-options.ts`
- `apps/dashboard/src/graphql/queries/workspace-member-activity.ts`
- `apps/dashboard/src/graphql/mutations/{invite-workspace-member,revoke-workspace-invitation,update-workspace-member-role,remove-workspace-member,grant-event-membership,revoke-event-membership}.ts`
- `apps/dashboard/src/modules/workspaces/members/api/use-*.ts`
- `apps/dashboard/src/modules/workspaces/invitations/api/use-*.ts`

## Acceptance Criteria

- All fragments, queries, mutations, and hooks listed above exist and
  compile with `pnpm codegen` + `pnpm typecheck` clean.
- Hooks return typed inputs/outputs and surface mapped error codes per spec.
- No new SDL surface is introduced.
- No new root `workspaceMember(id)` query is introduced.
- No components import documents directly.
- The list page can fetch active members and open invitations concurrently
  via two separate hooks.
- 0006 owns a minimal role-options hook; it does not depend on 0007's full
  roles management hooks.

## Test Expectations

- Optional Vitest `*.test.ts` unit tests for error mappers, co-located
  beside each helper (e.g.
  `apps/dashboard/src/modules/workspaces/members/lib/<helper>.test.ts`).
- Per [operating-manual.md §13](../../dev/operating-manual.md) and
  [`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), the
  dashboard test surface is Vitest unit tests over pure helpers only;
  no `*.test.tsx`, React Testing Library, jsdom, route integration
  tests, or MSW. Task 12 covers the extracted error mappers and other
  pure logic helpers.
- `pnpm --filter @runsheet/dashboard typecheck` must pass.

## Permission / Security Notes

- Backend authorization is mandatory: every mutation is permission-checked
  server-side by 0001. The frontend permission read from
  `Workspace.permissions` is convenience only.
- Workspace isolation is enforced server-side. The slug is a routing
  convenience.
- Permission checks fail closed.
- Raw invitation tokens never appear in any GraphQL response in production.
  The `inviteLink` dev-only field gated by
  `EXPOSE_INVITATION_LINK_IN_PAYLOAD` is not surfaced.
- Hooks never log mutation variables or invitation identifiers
  ([operating-manual.md §11](../../dev/operating-manual.md)).
- The activity metadata denylist applies to all reads consumed here; the
  hooks expose only the fields the surface renders.
- A future invitation activity feed would need a dedicated backend-authorized
  `WorkspaceInvitation.activity` (or equivalent) contract scoped by
  invitation id plus active workspace membership context. It must not be
  approximated with a broad workspace activity query and client filtering.

## Activity Logging Notes

- All activity rows are written server-side by the existing mutations
  ([0001-core-foundation.md §Activity Log](../../specs/0001-core-foundation.md)
  and the spec):
  - `workspace.member_invited`
  - `workspace.invitation_revoked`
  - `workspace.member_joined`
  - `workspace.member_role_changed`
  - `workspace.member_removed`
  - `event.membership_granted`
  - `event.membership_revoked`
- The dashboard does not write activity directly.

## Handoff Notes

- Tasks 04–09 consume these hooks; do not modify the document shapes after
  04 begins without updating downstream consumers.
- Task 11 verifies the backend wiring; Task 12 verifies the dashboard
  behavior.
