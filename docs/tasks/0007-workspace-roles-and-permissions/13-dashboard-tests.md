# 13. Dashboard tests (minimal and critical)

## Goal

Cover the dashboard surface introduced by 0007 with a **minimal, critical
test set** per [operating-manual.md §13](../../dev/operating-manual.md)
and the dashboard testing rules in
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md): Vitest
`*.test.ts` for pure logic, hooks, decision helpers, and error mapping
co-located beside the helper. Destructive-action safety and
security-adjacent UI gating are verified manually via the preview
workflow against the spec acceptance criteria.

Do **not** add `*.test.tsx`, React Testing Library, jsdom, route
integration tests, or MSW. The dashboard testing convention forbids them.

## Context

[0007-workspace-roles-and-permissions.md §Test Plan](../../specs/0007-workspace-roles-and-permissions.md)
enumerates the minimal set. The critical scope intentionally excludes
list rendering, tab switching, Overview edit rendering, permission
editor interaction rendering, restore role pill, assigned-users tab,
assign-user sub-dialog, mobile breakpoints, and the broad accessibility
audit — those are verified manually.

## Dependencies

- Tasks 04–11 in 0007.

## Scope

### Vitest unit (logic only) — `*.test.ts`

Co-locate beside each helper (per `apps/dashboard/CLAUDE.md`). No
`__tests__/` directory.

- **`permission-set-diff.test.ts`**: replace-set diff builder
  (`lib/permission-set-diff.ts`): given saved + pending key sets,
  returns `{ added, removed, final }`. The `final` array drives the
  `updateRolePermissions` payload; the backend metadata
  `{ added, removed, final_count }` is computed from this.
- **`scope-aware-key-filter.test.ts`**: scope-aware key filter
  (`lib/scope-aware-key-filter.ts`): event-scope role hides workspace
  administration / member management / role-management keys entirely;
  workspace-scope role permits every catalog key. Defense-in-depth
  against accidentally offering a key the backend would reject.
- **`duplicate-name-suffix.test.ts`**: returns " (copy)" /
  " (copy 2)" / " (copy 3)" / … given the source name and existing
  non-deleted names. Handles edge case where the source name already
  ends with " (copy)".
- **`delete-role-branch.test.ts`**: branch selector
  (`lib/delete-role-branch.ts`): given `assignedMemberCount`, open
  invitation count, and event-membership count, returns either
  `{ kind: 'rejection', counts }` or `{ kind: 'confirm' }`. Drives
  whether `deleteRole` ever fires.
- **Mutation error mappers**:
  - `use-update-role-permissions`: `role_permission_key_unknown`,
    `role_permission_key_duplicate`,
    `role_permission_key_wrong_scope` → inline-warning + form-toast
    keys; `role_permissions_empty_with_assignments` → form-toast key
    plus link target to the Assigned users tab; system-role rejection →
    generic toast (defense in depth); `permission_denied` →
    destructive toast.
  - `use-delete-role`: `role_in_use` → rejection-style key (the
    branch selector already prevents UI submission, but defense in
    depth); system-role rejection → generic toast; `permission_denied` →
    destructive toast.
  - `use-restore-role`: `role_name_conflict_on_restore` →
    form-level toast key; `permission_denied` → destructive toast.

### Manual preview-workflow checklist (no automated component tests)

Verified in the preview workflow. Document the run in the implementation
handoff (screenshots and/or short notes per item).

- **Security gating — system role detail is fully read-only**: render
  the role detail drawer for a system role. Across all three tabs
  (Overview, Permissions, Assigned users):
  - Every editable control renders `aria-disabled="true"`.
  - Permission toggles fire no mutation when clicked.
  - The name input and description textarea are non-editable.
  - The Duplicate role button is **actionable** (the only action
    permitted on a system role).
  Verify the read-only state holds even for an Owner caller — this is
  a data-decision (`isSystem = true`), not a permission gate.
- **Destructive safety — delete-role assigned-branch rejection**: a
  custom role with `assignedMemberCount > 0` opens the
  rejection-style dialog with:
  - The assignment count rendered in the dialog body.
  - An "Open assigned users" link whose `href` resolves to
    `/:workspaceSlug/settings/roles/:roleId/assigned-users`.
  - **No** `deleteRole` mutation fires (verify in the network panel).
  - Confirm / Cancel both close the dialog without firing a mutation.
- **Destructive safety — delete-role unassigned confirm**: a custom
  role with zero assignments opens the destructive confirm dialog
  with the documented copy. Confirm fires `deleteRole(roleId)`;
  Cancel fires nothing; Escape behaves as Cancel.

## Non-scope

- React Testing Library, jsdom, MSW, route integration tests, or any
  `*.test.tsx` file in the dashboard. The dashboard testing convention
  forbids them.
- A `__tests__/` directory under any dashboard module. Tests are
  co-located beside the helper.
- List rendering, tab switching, Overview edit rendering, Permissions
  editor interactions beyond the diff helper, restore-role pill,
  assigned-users tab, assign-user sub-dialog, mobile breakpoints,
  accessibility audit. All verified manually per spec.
- New backend tests. Coverage lives in Task 12 and 0001.
- End-to-end browser tests.
- Visual regression / screenshot diff tests.
- Hook integration tests.

## Implementation Notes

- Extract every helper out of components and hooks into standalone
  `lib/*.ts` files; tests target the helpers directly and live next
  to the helper as `*.test.ts`.
- Mutation hooks use the existing dashboard error-mapping primitives
  (`@/lib/form-errors`) with per-field overrides; tests assert against
  the localized key catalog (`roles.errors.*` / `errors.*`), not
  hardcoded English copy.
- For the delete-role preview checks, vary `assignedMemberCount` on
  the dev-mode workspace data to drive each branch (rejection vs.
  confirm).
- The denominator helper test (covered as part of `role-permission-count`
  unit logic in Task 04) uses a varied-size catalog to prove M is
  computed at read time, not hardcoded to "65". Keep that assertion
  even though it lives in the read-only foundation task's helper.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/roles/lib/permission-set-diff.ts` (helper) + `.test.ts`
- `apps/dashboard/src/modules/workspaces/roles/lib/scope-aware-key-filter.ts` (helper) + `.test.ts`
- `apps/dashboard/src/modules/workspaces/roles/lib/duplicate-name-suffix.ts` (helper) + `.test.ts`
- `apps/dashboard/src/modules/workspaces/roles/lib/delete-role-branch.ts` (helper) + `.test.ts`
- `apps/dashboard/src/modules/workspaces/roles/lib/update-role-permissions-error-map.ts` (helper) + `.test.ts`
- `apps/dashboard/src/modules/workspaces/roles/lib/delete-role-error-map.ts` (helper) + `.test.ts`
- `apps/dashboard/src/modules/workspaces/roles/lib/restore-role-error-map.ts` (helper) + `.test.ts`

## Acceptance Criteria

- All Vitest scenarios listed under [Scope](#scope) have at least one
  passing assertion, co-located beside the helper as `*.test.ts`.
- `pnpm --filter @runsheet/dashboard test` passes with the new tests.
- `pnpm --filter @runsheet/dashboard typecheck` passes.
- The dashboard contains **no** `*.test.tsx` files, no React Testing
  Library imports, no jsdom configuration, no MSW, and no
  route-integration tests added by this task.
- Tests are co-located beside the helper they cover (no `__tests__/`
  directory).
- Error mapper assertions use the localized `roles.errors.*` key
  catalog rather than hardcoded English strings.
- The manual preview-workflow checklist in [Scope](#scope) is executed
  and the run is documented in the implementation handoff (system-role
  read-only across tabs and callers; delete-role assigned-branch
  rejection; delete-role unassigned confirm).

## Test Expectations

- Backend: none (per scope; backend coverage is in Task 12 and 0001).
- Dashboard: every Vitest scenario above lands as a passing test
  co-located beside its helper.

## Permission / Security Notes

- System-role read-only is a **data-decision**, not a permission gate.
  The preview-workflow check confirms the UI respects this even for an
  Owner caller.
- Delete-role assigned-branch rejection is the production-UI safeguard
  against accidentally dropping a role with active assignments. The
  backend already rejects this; the UI prevents the mutation from
  firing at all.
- Workspace isolation is enforced server-side regardless of test setup.
- Permission checks fail closed: error mapper tests cover the
  `permission_denied` case.

## Activity Logging Notes

- Tests assert mutations are called via mocked hook spies. They do
  not assert on the activity log directly.
- Backend coverage of canonical `role.*` activity metadata lives in
  Task 12 and 0001.

## Handoff Notes

- When implementation lands, verify the roles surface end-to-end via
  the preview workflow against the spec acceptance criteria for
  Owner (full) and Admin (read-only across the surface).
- New error codes or new pure logic land an accompanying Vitest test
  co-located beside the helper. New destructive controls or new
  immutability guarantees (e.g. a future "archived role" state) land
  an entry in the manual preview-workflow checklist — not a new
  `*.test.tsx`.
