# Implementation Handoff

Date: 2026-05-16

## Scope Completed

- Added the four read-only SDL fields on `Role`:
  `assignedMemberCount`, `assignedMembers`, `assignedEventMemberships`, and
  `assignedInvitations`. The fields back the role-detail Assigned users tab
  and the per-role assignment count in the roles list.
- Added repository batch helpers
  (`workspaceMembershipsRepo.countByRoleIds`,
  `eventMembershipsRepo.countByRoleIds`,
  `workspaceInvitationsRepo.countOpenByRoleIds`) and DataLoaders keyed on
  role id, then exposed the field resolvers under
  `apps/api/src/modules/workspaces/roles/`.
- Added a `role(roleId)` root query and a `permissionCatalog(workspaceId)`
  argument so the dashboard can resolve a single role and the catalog from
  the same workspace context (commits `d6dbb03`, `7343cf7`).
- Wired the handwritten gql.tada documents and hooks under
  `apps/dashboard/src/graphql/{queries,mutations}/` and
  `apps/dashboard/src/modules/workspaces/roles/api/`.
- Implemented `/:workspaceSlug/settings/roles` with Workspace/Event scope
  tabs and System/Custom sections. The roles route now follows the 0006
  members optional path-param drawer structure so list state remains mounted
  while `/new`, `/:roleId`, `/:roleId/permissions`,
  `/:roleId/assigned-users`, and `/:sourceId/duplicate` animate as drawer
  states.
- Implemented the role detail drawer with Overview, Permissions, and
  Assigned users tabs as nested child routes, the create role + duplicate
  role flows, the Overview name/description edit, the
  permission editor with replace-set semantics, the Assigned users tab
  with hand-off navigation to the 0006 member drawer, the Assign user
  sub-dialog (workspace-scope → `updateWorkspaceMemberRole`; event-scope
  → `grantEventMembership`), and the delete + restore flows with the
  assigned-vs-unassigned rejection branches.
- Added the `roles.*` i18n namespace and the accessibility attributes for
  system-role read-only state, permission toggle rows, and the destructive
  confirm dialogs.
- Added backend integration coverage for the new read fields, the
  DataLoader batching, the cross-workspace isolation for system roles
  assigned across workspaces, and the `role.*` activity metadata shape
  (including `scope` in metadata). Dashboard coverage is pure Vitest
  unit tests for the replace-set diff builder, scope-aware permission
  filter, duplicate-name suffix generator, delete-role branch selector,
  and the mutation error mappers.

## Manual Preview Checklist

- Roles list renders Workspace and Event tabs, each with System and Custom
  sections; counts reflect `Role.assignedMemberCount`.
- System role detail is fully read-only across all three tabs; only
  Duplicate role is actionable.
- Custom role create: Owner can create a workspace-scope role or an
  event-scope role; scope locks after submission; `role.created` is
  recorded with `scope` in metadata.
- Duplicate role: pre-fills name with " (copy [n])" collision suffixing,
  locks scope, copies permissions. Deleted source role is rejected with a
  restore-first prompt.
- Permission editor: toggling produces the pending-changes footer; save
  replaces the set; backend rejects unknown keys, duplicates,
  scope-mismatched keys, and empty sets on assigned roles. The
  `role.permissions_changed` activity stores `{ added, removed, final_count }`.
- Soft delete: assigned-role delete renders the rejection dialog with the
  assignment count and the "Open assigned users" link; unassigned-role
  delete confirms and fires `deleteRole` (sets `deleted_at`; never hard
  deletes).
- Restore: deleted custom roles surface a Restore pill; name conflicts
  within `(workspace_id, scope)` are rejected.
- Assign user: workspace-scope role hands off to `updateWorkspaceMemberRole`;
  event-scope role opens an event picker and hands off to
  `grantEventMembership`. The button hides when the role is soft-deleted.
- Permission denominator is computed from the live `permissionCatalog`
  query, not hardcoded.
- Admin viewer: read-only across all three tabs; no Create / Duplicate /
  Delete actions appear.
- Viewer / Event Creator / Guestlist Manager / Check-in Staff cannot reach
  `/:workspaceSlug/settings/roles`.

## Rendered QA Notes

- Compared `docs/designs/templates/roles-permissions.html` and
  `docs/designs/roles-permissions/*.png` against the running dashboard at
  `http://localhost:3300/runsheet/settings/roles`.
- Verified the compact template direction in-browser: 32px toolbar controls,
  underline scope tabs, System/Custom grouped table, selected row indicator,
  640px right-side drawer, dimmed list behind the drawer, and compact
  Overview/Permissions/Assigned users tab treatment.
- Verified interaction flow:
  list route → role row click → `/settings/roles/:roleId` drawer,
  direct `/permissions` tab route, and direct `/assigned-users` tab route.
- Verified fresh browser console health after reload: no new warnings or
  errors after the graphcache `Permission` key config and router-link button
  semantic fixes.

## Deviations / Notes

- The "Last updated by" actor attribution remains omitted (open question
  in the spec). The drawer only shows `updated_at`.
- The Permissions tab exposes only `All / Enabled / Disabled` chips. The
  design's "Approval workflow" / "Sensitive" chips are not implemented
  (no classification axis on permission keys).
- The Workspace permission-catalog argument is part of this slice and lets
  the catalog query carry verified workspace context for forward
  compatibility (commit `7343cf7`). Workspace isolation for system-role
  assignment counts/lists is preserved by passing the active workspace
  through every loader and resolver.

## Wrap-up

Quality gates run after the change:

- `pnpm --filter @runsheet/api codegen`
- `pnpm --filter @runsheet/dashboard codegen`
- `pnpm --filter @runsheet/api typecheck`
- `pnpm --filter @runsheet/dashboard typecheck`
- `pnpm --filter @runsheet/api test -- src/modules/workspaces/roles/permissions.test.ts src/modules/workspaces/roles/guards.test.ts src/core/permissions/permissions.constants.test.ts`
- `pnpm --filter @runsheet/api test:integration -- src/db/repositories/role-assignments.integration.test.ts src/modules/workspaces/roles/resolvers.integration.test.ts`
- `pnpm --filter @runsheet/dashboard test -- src/modules/workspaces/roles/lib/permission-set-diff.test.ts src/modules/workspaces/roles/lib/scope-aware-key-filter.test.ts src/modules/workspaces/roles/lib/duplicate-name-suffix.test.ts src/modules/workspaces/roles/lib/delete-role-branch.test.ts src/modules/workspaces/roles/lib/role-error-map.test.ts src/modules/workspaces/roles/lib/role-permission-count.test.ts src/modules/workspaces/roles/lib/parse-role-route.test.ts`
- `pnpm --filter @runsheet/api lint`
- `pnpm --filter @runsheet/dashboard lint`
- `pnpm --filter @runsheet/api build`
- `pnpm --filter @runsheet/dashboard build`
