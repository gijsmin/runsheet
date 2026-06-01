# 06. Custom role Overview edit

## Goal

Make the existing custom role's Overview tab name and description inputs
editable. Saving fires `updateRole(roleId, input)` from 0001. System roles
remain read-only.

## Context

[0007-workspace-roles-and-permissions.md §Overview tab](../../specs/0007-workspace-roles-and-permissions.md)
specifies that custom roles allow editing name and description; system
roles are immutable. Saving uses the existing `updateRole` mutation;
backend validation enforces 1–60 char name uniqueness within
`(workspace_id, scope)` (case-insensitive) and ≤500 char description.

## Dependencies

- 04 roles-list-and-detail-read-only (Overview tab exists in read-only
  mode).
- 03 dashboard-graphql-documents-and-hooks (`useUpdateRole`).
- 0001 core foundation: `updateRole`.

## Scope

- For custom roles (`isSystem = false`) and viewers with
  `workspace.roles.update`, render the Overview tab name and description
  inputs as editable.
- Pending changes tracked client-side; a sticky footer renders
  "{n} changes pending · Discard · Save changes" when at least one field
  is dirty.
- Save fires `updateRole(roleId, { name?, description? })` with only
  the changed fields.
- On success, refetch the role and clear the dirty state.
- Discard restores the saved values.
- For system roles, every Overview input remains read-only (rendered as a
  disabled input with `aria-disabled="true"`); the sticky footer never
  appears.
- For viewers without `workspace.roles.update`, every Overview input is
  read-only and the footer is hidden.
- Error mapping (per Task 03's error mapper):
  - `role_name_taken` → field error on name.
  - `role_name_invalid` → field error on name.
  - `role_description_too_long` → field error on description.
  - system-role mutation rejection → silent at the UI layer (UI gates
    should prevent this); maps to generic toast as defense in depth.
  - `permission_denied` → destructive toast.

## Non-scope

- Permission editor — Task 07.
- Create / duplicate — Task 05.
- Delete / restore — Task 10.
- Renaming system roles — explicitly rejected by 0001's validation.
- Adding actor attribution to the role detail — explicitly out of scope
  per spec.

## Implementation Notes

- Reuse `@runsheet/ui` form primitives. Use the shared validation
  schemas from `@runsheet/validation` if 0001 / role-management schemas
  are already exported there.
- The sticky footer should be the same primitive used by Task 07's
  Permissions tab footer — extract a shared footer if scope is large
  enough. Keep it module-local to the roles concern; do not promote to
  `@runsheet/ui` until reuse is needed across multiple specs.
- Self-lockout prevention: this surface does not affect the caller's
  own permissions because system roles are immutable. No additional
  guard is needed.
- Name uniqueness is case-insensitive within `(workspace_id, scope)`.
  Client-side validation can warn on obvious collisions; the backend
  remains authoritative.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/roles/components/role-detail-overview-tab.tsx`
  (extend with editable inputs and save behavior)
- `apps/dashboard/src/modules/workspaces/roles/components/role-overview-save-footer.tsx`
  (new — or shared with Task 07)
- `apps/dashboard/src/modules/workspaces/roles/hooks/use-role-overview-form.ts`
  (new — dirty-state and submit orchestration)

## Acceptance Criteria

- For a custom role and a viewer with `workspace.roles.update`, name and
  description inputs are editable.
- Sticky save footer appears when at least one field is dirty.
- Save fires `updateRole(roleId, { name?, description? })` with only
  changed fields.
- On success the form clears and the role refetches.
- Discard restores saved values.
- For system roles, every Overview input is disabled with
  `aria-disabled="true"`; the footer never appears.
- For viewers without `workspace.roles.update`, every Overview input is
  read-only and the footer is hidden.
- Error codes are mapped per the documented `roles.errors.*` keys.

## Test Expectations

Per [operating-manual.md §13](../../dev/operating-manual.md) and
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), dashboard
tests are Vitest `*.test.ts` only: pure-logic helpers, hooks, decision
helpers, and error mapping co-located beside the helper. Do not add
`*.test.tsx`, React Testing Library, jsdom, route integration tests, or
MSW. Destructive-safety, security-gating, and partial-failure recovery
verification happens in the preview workflow.

- **Vitest unit (logic only — covered by Task 13)**:
  - Overview dirty-state compute helper: trimmed-equal values report
    clean.
  - Overview changed-fields payload builder: sends only changed
    fields to `updateRole`.
  - `useUpdateRole` error mapper: `role_name_taken`,
    `role_name_invalid`, `role_description_too_long`,
    system-role rejection, `permission_denied`, unknown.
- **Manual verification (preview workflow)**:
  - Custom role Overview tab submits name / description changes;
    collision errors render as field-level messages.
  - System role Overview inputs are disabled.
  - Viewer without `workspace.roles.update` cannot edit (inputs
    disabled, footer hidden).

## Permission / Security Notes

- Backend authorization is mandatory: `updateRole` enforces
  `workspace.roles.update` and rejects system role targets regardless of
  UI state. The mutation is Owner-only in MVP.
- Workspace isolation is enforced server-side.
- Permission checks fail closed.
- Frontend permission gating is convenience only.
- Activity metadata denylist applies.

## Activity Logging Notes

- `role.updated` — target: `role`. Metadata follows the existing backend
  activity contract and records role identity, scope, custom-role state, and
  workspace id, plus `{ field: { from, to } }` entries for `name` and
  `description`. Recorded server-side by `updateRole`.
- The dashboard does not write activity directly.
- Activity metadata never includes raw tokens, hashes, raw URLs,
  storage keys, passwords, or secrets.

## Handoff Notes

- Task 07 owns the Permissions tab editor.
- Task 11 finalizes locale strings for save/discard copy.
- Task 13 covers the assertion set above.
