# 07. Permission editor

## Goal

Wire the Permissions tab editor for custom roles: replace-set semantics
via `updateRolePermissions`, the sticky pending-changes footer, the
filter chips (All / Enabled / Disabled), category accordions, and the
scope-aware validation mapping. System roles remain read-only.

## Context

[0007-workspace-roles-and-permissions.md §Permissions tab](../../specs/0007-workspace-roles-and-permissions.md)
specifies the editor mechanics, the replace-set save semantics, and the
filter chips that exclude "Approval workflow" and "Sensitive".
[0001-core-foundation.md §Validation Rules](../../specs/0001-core-foundation.md)
defines the scope-aware key validation and the empty-set rejection when
the role has assignments.

## Dependencies

- 04 roles-list-and-detail-read-only (Permissions tab exists in
  read-only mode).
- 03 dashboard-graphql-documents-and-hooks (`useUpdateRolePermissions`,
  `usePermissionCatalog`).
- 0001 core foundation: `updateRolePermissions`.

## Scope

- For custom roles (`isSystem = false`) and viewers with
  `workspace.roles.permissions.update`, render the Permissions tab
  toggles as interactive.
- Toggling a permission updates client-side state. The form tracks the
  full desired set (replace-set semantics).
- A sticky footer "{n} changes pending · Discard · Save changes" renders
  when at least one toggle differs from the saved state. Save fires
  `updateRolePermissions(roleId, permissionKeys)` with the full desired
  set. Discard restores the saved set.
- Category accordions use proper `aria-expanded`. Expand all / Collapse
  all controls work as expected.
- Search input filters per-permission rows by name or helper copy
  (case-insensitive substring) within categories.
- Filter chips:
  - **All** — every catalog permission visible.
  - **Enabled** — only the role's currently selected keys.
  - **Disabled** — only the unselected keys.
  - No "Approval workflow" chip. No "Sensitive" chip.
- Category-level toggle: when every per-permission toggle in a category
  is on, the category toggle reads "All N enabled". Clicking the
  category toggle in dirty editor mode batch-toggles every permission in
  the category (subject to client-side scope-aware filtering — rows for
  permission keys not valid for the role's scope are hidden entirely and
  never participate in the batch toggle).
- For system roles, every toggle renders `aria-disabled="true"` and the
  category accordions remain read-only.
- Scope-aware key filtering: rows for permission keys not valid for the
  role's scope are hidden entirely (not just disabled). For event-scope
  roles, workspace administration, member management, and role
  management keys are not shown.
- Validation mapping (per Task 03's error mapper):
  - `role_permission_key_unknown` → inline toggle warning on the
    affected key + form-level toast.
  - `role_permission_key_duplicate` → form-level toast (should not
    happen if UI computes the set correctly; defense in depth).
  - `role_permission_key_wrong_scope` → inline toggle warning on the
    affected key + form-level toast.
  - `role_permissions_empty_with_assignments` → form-level toast: the
    role has assignments and cannot save an empty set; the UI offers an
    inline link to the Assigned users tab.
  - system-role mutation rejection → silent (UI should prevent this);
    maps to generic toast as defense in depth.
  - `permission_denied` → destructive toast.

## Non-scope

- Editing system roles. Explicitly rejected per spec.
- Create / duplicate — Task 05.
- Overview name/description edit — Task 06.
- Delete / restore — Task 10.
- Adding new categories or permission classification (e.g. "Sensitive").
  The catalog is owned by 0001; future categories appear in catalog
  order automatically.

## Implementation Notes

- Replace-set semantics: the dashboard sends the full desired set, not a
  diff. The backend computes the diff and emits
  `role.permissions_changed` with `{ added, removed, final_count }`.
- The permission count denominator M for the tab header and the
  category headers ("N of M enabled") comes from the live
  `permissionCatalog` filtered by the role's scope. Reuse the Task 04
  helper `role-permission-count.ts`.
- Catalog order is canonical; do not sort client-side. The category
  order is fixed: `workspace`, `members`, `roles`, `events`, `activity`
  plus any future categories in catalog order.
- The category-level batch toggle is a UX nicety; if any keys in the
  category are hidden by scope filtering, those keys are not included in
  the batch toggle.
- Intermediate states with an empty set are allowed during editing; the
  empty-set guard only triggers at save time when the role has
  assignments. Render a warning under the footer if the role has
  assignments and the current set is empty.
- The category accordion should default to collapsed; the Permissions
  tab header should show the total count without forcing expansion.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/roles/components/role-detail-permissions-tab.tsx`
  (extend to editable mode)
- `apps/dashboard/src/modules/workspaces/roles/components/permission-category-card.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/roles/components/permission-row.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/roles/components/permission-filter-chips.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/roles/components/permissions-save-footer.tsx`
  (new — or shared with Task 06)
- `apps/dashboard/src/modules/workspaces/roles/hooks/use-permission-editor.ts`
  (new — dirty-state, batch toggle, scope-aware filtering)

## Acceptance Criteria

- For a custom role and a viewer with
  `workspace.roles.permissions.update`, toggles are interactive.
- Toggling a permission updates the pending set; the footer appears when
  the pending set differs from saved.
- Save fires `updateRolePermissions(roleId, permissionKeys)` with the
  full desired set. On success, the form clears and the role refetches.
- Discard restores the saved set.
- Filter chips include only **All / Enabled / Disabled**. No "Approval
  workflow" chip. No "Sensitive" chip.
- Category accordions use `aria-expanded`. Expand all / Collapse all
  controls work.
- For event-scope roles, workspace administration / member management /
  role management permission rows are hidden entirely.
- Empty-set with assignments raises a form-level toast keyed under
  `roles.errors.permissionsEmptyWithAssignments`; the UI offers a link
  to the Assigned users tab.
- The permission count denominator is computed at read time from the
  live catalog filtered by scope.
- System roles render every toggle disabled with `aria-disabled="true"`.

## Test Expectations

Per [operating-manual.md §13](../../dev/operating-manual.md) and
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), dashboard
tests are Vitest `*.test.ts` only: pure-logic helpers, hooks, decision
helpers, and error mapping co-located beside the helper. Do not add
`*.test.tsx`, React Testing Library, jsdom, route integration tests, or
MSW. Destructive-safety, security-gating, and partial-failure recovery
verification happens in the preview workflow.

- **Vitest unit (logic only — covered by Task 13)**:
  - Replace-set diff builder: returns `{ added, removed, final }`
    from saved + pending sets.
  - Filter chip predicate: `All` / `Enabled` / `Disabled` against the
    catalog and the pending set.
  - Scope-aware key filter: hides workspace administration / member
    management / role-management keys for event-scope roles.
  - Category accordion data shape helper (counts in catalog order).
  - Empty-set guard: returns the form-level toast key plus link
    target when the role has assignments and the pending set is empty.
  - Category-level batch toggle: scope-hidden rows are never added
    to the pending set.
  - `useUpdateRolePermissions` error mapper for every documented
    code.
- **Manual verification (preview workflow)**:
  - Toggling a permission marks the form dirty; pending-changes
    footer appears.
  - Discard reverts; Save fires `updateRolePermissions` with the full
    set.
  - Filter chips include only All / Enabled / Disabled.
  - Empty-set with assignments raises the form-level toast and the
    link to Assigned users.
  - Event-scope role hides workspace administration / member
    management / role-management permission rows entirely.
  - System role toggles render disabled.
- Backend coverage in Task 12 + 0001's mutation tests.

## Permission / Security Notes

- Backend authorization is mandatory: `updateRolePermissions` enforces
  `workspace.roles.permissions.update` and the scope-aware key
  validation regardless of UI state. The mutation is Owner-only in MVP.
- Workspace isolation is enforced server-side.
- Permission checks fail closed.
- The custom event-role validator on the backend rejects workspace
  administration, member management, and role-management keys on
  event-scope roles. The UI hides those rows entirely so they are
  unreachable.
- Privilege escalation risk in MVP: role mutations are Owner-only and
  Owners hold every catalog key; there is no actor-exceeds-self
  scenario. The spec flags this as future review only.
- Frontend permission gating is convenience only.
- Activity metadata denylist applies.

## Activity Logging Notes

- `role.permissions_changed` — target: `role`. Metadata follows the
  existing backend activity contract and records role identity, scope,
  custom-role state, workspace id, `added`, `removed`, and `final_count`.
  Do NOT include the full final permission list.
- Recorded server-side by `updateRolePermissions`.
- The dashboard does not write activity directly.

## Handoff Notes

- Task 11 finalizes the locale catalog for category names, helper copy
  resolved from `Permission.description`, and footer/toast strings.
- Task 13 covers the assertion set above.
