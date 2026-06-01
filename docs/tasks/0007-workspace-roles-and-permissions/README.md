# Workspace Roles and Permissions Tasks

## Spec

[docs/specs/0007-workspace-roles-and-permissions.md](../../specs/0007-workspace-roles-and-permissions.md) — Status: shipped.

> Audit (2026-05-21): every task is landed; status column below already
> reads `shipped`.

## Overview

Spec 0007 completes the `/:workspaceSlug/settings/roles` product surface on
top of the foundations shipped by 0001 (the generic `roles` table with
`scope` ∈ {`workspace`, `event`}, the seeded system roles, the
`roles.permissions` JSONB array, every role-management mutation, the
`permissionCatalog` query, the `workspace.roles.*` keys, and the canonical
`role.*` activity types) and 0002 (the dashboard shell). 0007's roles
surface lives under the same `/:workspaceSlug/settings` layout introduced
by [0005-workspace-settings.md](../../specs/0005-workspace-settings.md).

The spec introduces **no new mutations** and **no new migrations**. The only
backend additions are read-only SDL fields on `Role`:
`assignedMemberCount`, `assignedMembers`, `assignedEventMemberships`, and
`assignedInvitations`. All write paths reuse existing 0001 mutations:
`createRole`, `updateRole`, `updateRolePermissions`, `deleteRole`,
`restoreRole`, plus `updateWorkspaceMemberRole` and `grantEventMembership`
for the Assign user flow.

Owner-only access applies to every role-management mutation in MVP. Admin
gets read-only across the surface via `workspace.roles.view` plus
`workspace.permissions.view`. Other personas cannot reach the route.

## Task Order

| # | Task file | Purpose | Dependencies | Status |
|---|-----------|---------|--------------|--------|
| 01 | [01-backend-read-fields-sdl.md](01-backend-read-fields-sdl.md) | Add the four read-only SDL fields on `Role`; SDL/codegen only | 0001 SDL surface | shipped |
| 02 | [02-repository-batch-helpers-and-dataloaders.md](02-repository-batch-helpers-and-dataloaders.md) | Repository batch helpers, DataLoaders, and field resolvers for workspace-scoped role assignment counts and lists | 01 | shipped |
| 03 | [03-dashboard-graphql-documents-and-hooks.md](03-dashboard-graphql-documents-and-hooks.md) | Handwritten gql.tada documents and hooks for roles list, role detail, catalog, assigned users, mutations | 01–02, 0001 mutations | shipped |
| 04 | [04-roles-list-and-detail-read-only.md](04-roles-list-and-detail-read-only.md) | Read-only roles list (workspace/event tabs, system/custom sections) and read-only role detail drawer (Overview, Permissions, Assigned users tabs) | 03 | shipped |
| 05 | [05-create-and-duplicate-role.md](05-create-and-duplicate-role.md) | Create role flow + Duplicate role flow (both via `createRole`) | 04 | shipped |
| 06 | [06-custom-role-overview-edit.md](06-custom-role-overview-edit.md) | Custom role Overview tab name/description edit via `updateRole` | 04 | shipped |
| 07 | [07-permission-editor.md](07-permission-editor.md) | Permission editor with replace-set semantics, sticky pending-changes footer, filter chips, validation mapping | 04 | shipped |
| 08 | [08-assigned-users-tab.md](08-assigned-users-tab.md) | Assigned users tab rendering workspace assignments, event assignments, pending invitations; navigation to member drawer in 0006 | 04 | shipped |
| 09 | [09-assign-user-from-role-detail.md](09-assign-user-from-role-detail.md) | Assign user sub-dialog: workspace-scope role uses `updateWorkspaceMemberRole`; event-scope role uses `grantEventMembership` | 08 | shipped |
| 10 | [10-delete-and-restore-role.md](10-delete-and-restore-role.md) | Delete (soft) and restore custom role flows with the documented assigned-vs-unassigned rejection branches | 04 | shipped |
| 11 | [11-i18n-accessibility-polish.md](11-i18n-accessibility-polish.md) | `roles.*` i18n namespace, accessibility attributes, mobile and keyboard polish | 04–10 | shipped |
| 12 | [12-backend-tests.md](12-backend-tests.md) | Backend integration tests for the new read fields, DataLoaders, and role activity metadata shape | 01–02 | shipped |
| 13 | [13-dashboard-tests.md](13-dashboard-tests.md) | Dashboard component/integration tests across the surface | 04–11 | shipped |

See [implementation-handoff.md](implementation-handoff.md) for the completion
record.

## Dependency Graph

```
01 backend-read-fields-sdl
   └── 02 repository-batch-helpers-and-dataloaders
         ├── 03 dashboard-graphql-documents-and-hooks
         │     └── 04 roles-list-and-detail-read-only
         │           ├── 05 create-and-duplicate-role
         │           ├── 06 custom-role-overview-edit
         │           ├── 07 permission-editor
         │           ├── 08 assigned-users-tab
         │           │     └── 09 assign-user-from-role-detail
         │           └── 10 delete-and-restore-role
         └── 12 backend-tests
04–10 ──> 11 i18n-accessibility-polish
04–11 ──> 13 dashboard-tests
```

## Suggested Implementation Sequence

The spec recommends a phased order. This directory mirrors it:

1. **Phase A — Backend read fields:**
   - 01 backend-read-fields-sdl
   - 02 repository-batch-helpers-and-dataloaders
   - 12 backend-tests (alongside 01–02)
2. **Phase B — Dashboard wiring:**
   - 03 dashboard-graphql-documents-and-hooks (single PR)
3. **Phase C — Read-only foundation:**
   - 04 roles-list-and-detail-read-only — unblocks browsing for Admin and
     Owner before any role mutation lands.
4. **Phase D — Custom role mutations, each independently reviewable:**
   - 05 create-and-duplicate-role
   - 06 custom-role-overview-edit
   - 07 permission-editor (the biggest UI slice)
   - 08 assigned-users-tab
   - 09 assign-user-from-role-detail
   - 10 delete-and-restore-role
5. **Phase E — Polish:**
   - 11 i18n-accessibility-polish (after 04–10)
   - 13 dashboard-tests (alongside 04–11; do not defer to the very end)

Recommended PR cadence:
- One PR for 01–02 with 12's tests.
- One PR for 03.
- One PR for 04.
- One PR per mutation slice (05, 06, 07, 08, 09, 10).
- One PR for 11.
- One PR (or merged into the slice PRs) for 13.

## Cross-Spec Dependencies

- **Depends on 0001 core foundation**: the `roles` table, system role seeds,
  `roles.permissions` JSONB shape, every role-management mutation
  (`createRole`, `updateRole`, `deleteRole`, `restoreRole`,
  `updateRolePermissions`), the `permissionCatalog` query, the
  `workspace.roles.*` keys, the role-deletion soft-delete semantics, and
  the canonical `role.*` activity types are owned by 0001.
- **Depends on 0002 dashboard shell and workspace navigation**: the
  authenticated `_app` route group and the workspace boundary.
- **Depends on 0005 workspace settings**: 0007's `roles` child route lives
  under the `/:workspaceSlug/settings` layout introduced by Task 01 of
  0005. The layout must render an `<Outlet />`; do not assume a single
  index child.
- **Depends on 0006 workspace members and invitations**: the Assigned
  users tab in 0007 navigates to the member detail drawer at
  `/:workspaceSlug/members/:workspaceMembershipId` for active rows and
  `/:workspaceSlug/members/invitations/:invitationId` for pending
  invitations. These path-based child routes are owned by 0006
  (Tasks 04 / 06 in that directory). The Assign user sub-dialog calls
  `updateWorkspaceMemberRole` (workspace-scope role) or
  `grantEventMembership` (event-scope role), both wired by 0006's
  dashboard hooks. Coordinate hook reuse rather than duplicating. 0006 also
  owns the minimal workspace role-options hook needed by members; 0007 may
  reuse or extend it for the full roles management surface.
- **System role assignment scoping**: system role ids are global. All
  `Role.assigned*` helpers, loaders, and resolvers must carry verified
  active workspace context (for example `{ workspaceId, roleId }`) so
  assignment counts/lists never leak across workspaces.

## Completion Checklist

- [ ] All thirteen task files written and reflect the approved spec text
  without inventing behavior.
- [ ] No database schema changes or migrations are added; read-only GraphQL
  SDL changes are expected.
- [ ] All existing 0001 mutations are wired without being reimplemented:
  `createRole`, `updateRole`, `updateRolePermissions`, `deleteRole`,
  `restoreRole`.
- [ ] The Assign user sub-dialog reuses 0006's mutations
  (`updateWorkspaceMemberRole`, `grantEventMembership`) and member-drawer
  navigation URL shapes; nothing is duplicated.
- [ ] Every role-management surface is Owner-only in MVP; Admin gets
  read-only across the surface; Viewer / Event Creator / Guestlist
  Manager / Check-in Staff cannot reach the route.
- [ ] Delete is implemented as a soft delete, never a hard delete.
- [ ] Permission editor uses replace-set semantics with the documented
  validation mapping.
- [ ] System role mutation attempts are rejected at the backend regardless
  of UI state.
- [ ] i18n keys live under `roles.*`.
- [ ] Backend tests cover the read-field shapes, DataLoader batching, the
  permission validation rules, and the activity metadata shape
  (`role.*` types including `scope`).
- [ ] Backend tests cover cross-workspace leakage for global system role
  assignment counts/lists.
- [ ] Dashboard tests cover the full surface for Owner and Admin viewers
  and that Viewer cannot reach the route.
- [ ] README dependency graph and sequence remain accurate as tasks are
  refined during implementation.
