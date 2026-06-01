# 10. Delete and restore custom role flow

## Goal

Wire the soft-delete and restore flows for custom roles. Delete uses
`deleteRole(roleId)` from 0001; restore uses `restoreRole(roleId)` from
0001. The delete confirm dialog has two branches: assigned (rejection
with counts) and unassigned (confirm dialog). System roles cannot be
deleted or restored.

## Context

[0007-workspace-roles-and-permissions.md §Soft delete and restore](../../specs/0007-workspace-roles-and-permissions.md)
specifies the kebab "Delete role" affordance, the assigned-vs-unassigned
dialog branches, and the Restore role pill that appears on a
soft-deleted role's Overview Status field.
[`CONVENTIONS.md` §Deletion Conventions](../../ai/CONVENTIONS.md):
`workspace.roles.delete` is a non-destructive delete; the row is never
hard-deleted.

## Dependencies

- 04 roles-list-and-detail-read-only (drawer chrome and kebab placeholder
  exist).
- 03 dashboard-graphql-documents-and-hooks (`useDeleteRole`,
  `useRestoreRole`).
- 08 assigned-users-tab (rejection dialog links to the Assigned users
  tab).
- 0001 core foundation: `deleteRole`, `restoreRole`.

## Scope

- For custom roles (`isSystem = false`) and viewers with
  `workspace.roles.delete`:
  - Wire the kebab menu's **Delete role** entry. Click opens a
    destructive confirm dialog with two branches:
    - **Assigned branch**: when `assignedMemberCount > 0` OR the role
      has open invitations OR event memberships, the dialog renders a
      rejection-style message with the assignment count(s) and a
      primary action "Open assigned users" (switches the drawer to the
      Assigned users tab via the
      `/:workspaceSlug/settings/roles/:roleId/assigned-users` child
      route). **No `deleteRole`
      mutation fires** in this branch.
    - **Unassigned branch**: dialog title "Delete {role name}?", body
      "Members and invitations can no longer reference this role until
      it is restored." Confirm fires `deleteRole(roleId)`. On success:
      close the dialog, close the drawer if appropriate (or leave it
      open with the deleted state visible if the surface supports
      browsing soft-deleted roles), and refetch the roles list. The
      list hides soft-deleted roles by default per spec.
- For custom roles and viewers with `workspace.roles.restore`:
  - Surface a small "Restore role" pill near the Status field in the
    Overview tab, visible only when the role is deleted
    (`isDeleted = true`) and the viewer holds
    `workspace.roles.restore`.
  - Click opens a neutral confirm dialog: title "Restore {role name}?".
    Confirm fires `restoreRole(roleId)`. On success: refetch the role
    detail and the roles list.
- Error mapping for delete:
  - `role_in_use` → handled inline by the rejection branch above (the
    backend asserts this; the UI mirrors).
  - system-role mutation rejection → silent at the UI layer (UI gates
    should prevent this); maps to generic toast as defense in depth.
  - `permission_denied` → destructive toast.
  - Unknown → destructive toast.
- Error mapping for restore:
  - `role_name_conflict_on_restore` → form-level toast keyed under
    `roles.errors.roleNameConflictOnRestore` with copy explaining the
    case-insensitive name collision; the dialog stays open so the user
    can decide to cancel and rename first (renaming a deleted role is
    out of scope per spec).
  - `permission_denied` → destructive toast.
  - Unknown → destructive toast.
- The kebab entry "Delete role" is hidden entirely:
  - When the role is a system role.
  - When the role is already soft-deleted.
  - When the viewer lacks `workspace.roles.delete`.

## Non-scope

- Hard delete. Not in MVP. The backend marks the role deleted with the
  existing soft-delete timestamp.
- The Assigned users list and pagination — Task 08.
- Create / duplicate / overview edit / permissions edit — Tasks 05–07.
- Renaming a soft-deleted role from the Restore dialog. The spec leaves
  this open.

## Implementation Notes

- Use the destructive confirm dialog primitive from `@runsheet/ui` for
  the unassigned-delete and the neutral confirm dialog primitive for the
  restore.
- The rejection-with-counts dialog renders a short summary like:
  - Workspace-scope role: "{n} members and {m} pending invitations are
    assigned to this role."
  - Event-scope role: "{n} event memberships reference this role."
- The "Open assigned users" action navigates to
  `/:workspaceSlug/settings/roles/:roleId/assigned-users` via
  TanStack Router `<Link>` rather than imperative navigation.
- For the Restore pill, render alongside the Status field in the
  Overview details table. Style matches the existing read-only status
  pill primitive.
- Renaming-while-deleted-then-restore is intentionally not exposed in
  this task. If the spec's open question is later resolved, add a
  dedicated task.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/roles/components/delete-role-confirm-dialog.tsx`
  (new — both branches in one component, switching on assigned counts)
- `apps/dashboard/src/modules/workspaces/roles/components/restore-role-confirm-dialog.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/roles/components/role-detail-drawer.tsx`
  (extend kebab menu and Status pill)
- `apps/dashboard/src/modules/workspaces/roles/components/role-detail-overview-tab.tsx`
  (extend with Restore pill)

## Acceptance Criteria

- For a custom role with no assignments and a viewer with
  `workspace.roles.delete`, the kebab "Delete role" entry opens the
  unassigned confirm dialog. Confirm fires `deleteRole(roleId)`. On
  success, the row leaves the list (the list hides soft-deleted roles
  by default).
- For a custom role with assignments, the same path opens the rejection
  dialog with assignment counts and the "Open assigned users" link. No
  `deleteRole` mutation fires.
- For a soft-deleted custom role and a viewer with
  `workspace.roles.restore`, the Restore role pill appears in the
  Overview Status field. Click opens a neutral confirm dialog; confirm
  fires `restoreRole(roleId)`. On success the role detail refetches.
- The "Delete role" kebab entry is hidden for system roles, already-
  deleted roles, and viewers without `workspace.roles.delete`.
- The Restore pill is hidden for non-deleted roles and viewers without
  `workspace.roles.restore`.
- Error codes are mapped per the documented `roles.errors.*` keys.
- Delete never hard-deletes the row (the backend marks it soft-deleted).

## Test Expectations

Per [operating-manual.md §13](../../dev/operating-manual.md) and
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), dashboard
tests are Vitest `*.test.ts` only: pure-logic helpers, hooks, decision
helpers, and error mapping co-located beside the helper. Do not add
`*.test.tsx`, React Testing Library, jsdom, route integration tests, or
MSW. Destructive-safety, security-gating, and partial-failure recovery
verification happens in the preview workflow.

- **Vitest unit (logic only — covered by Task 13)**:
  - Delete branch selector: returns `{ kind: 'rejection', counts }`
    when any of `assignedMemberCount > 0`, open invitations, or event
    memberships exist; otherwise `{ kind: 'confirm' }`.
  - `useDeleteRole` error mapper: `role_in_use` →
    rejection-style key; system-role rejection → generic toast;
    `permission_denied` → destructive toast.
  - `useRestoreRole` error mapper:
    `role_name_conflict_on_restore` → form-level toast key;
    `permission_denied` → destructive toast.
- **Manual preview check (destructive safety — covered by Task 13)**:
  - Delete-role assigned-branch rejection: an assigned custom role
    opens the rejection dialog with assignment counts rendered and an
    "Open assigned users" link; no `deleteRole` mutation fires
    (verify in the network panel).
  - Delete-role unassigned confirm: an unassigned custom role opens
    the destructive confirm dialog; Confirm fires `deleteRole`;
    Cancel and Escape fire nothing.
- **Manual verification (preview workflow)**:
  - Restore role pill surfaces only on a soft-deleted custom role;
    restoring works.
  - `role_name_conflict_on_restore` renders the form-level toast and
    keeps the dialog open.
  - On successful delete the drawer closes and the row leaves the list.
- Backend coverage in 0001 (existing) and Task 12 for activity shape.

## Permission / Security Notes

- Backend authorization is mandatory: `deleteRole` and `restoreRole`
  enforce `workspace.roles.delete` and `workspace.roles.restore`
  respectively, and reject system role targets, regardless of UI state.
  Both mutations are Owner-only in MVP.
- Workspace isolation is enforced server-side.
- Permission checks fail closed.
- Last-owner / Owner-target protection: not applicable here because
  system roles (including Owner) are immutable. The `deleteRole`
  validation rejects system role targets.
- Activity metadata denylist applies.

## Activity Logging Notes

- `role.deleted` — target: `role`. Metadata: `{ role_id, scope,
  workspace_id }`. Recorded server-side when `deleteRole` marks the role
  soft-deleted.
- `role.restored` — target: `role`. Metadata: `{ role_id, scope,
  workspace_id }`. Recorded server-side by `restoreRole`.
- The dashboard does not write activity directly.

## Handoff Notes

- Task 11 finalizes locale strings for the dialogs and pill copy.
- Task 13 covers the assertion set above.
