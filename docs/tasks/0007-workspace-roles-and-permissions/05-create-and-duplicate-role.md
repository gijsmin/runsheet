# 05. Create role and Duplicate role flows

## Goal

Wire the Create role flow (empty form) and the Duplicate role flow
(pre-filled form) on top of the read-only foundation from Task 04. Both
flows submit `createRole(workspaceId, input)` from 0001.

## Context

[0007-workspace-roles-and-permissions.md §Create role / Duplicate role](../../specs/0007-workspace-roles-and-permissions.md)
specifies the path-based child routes (`/:workspaceSlug/settings/roles/new`
with a `?scope=workspace|event` query parameter, and
`/:workspaceSlug/settings/roles/:sourceId/duplicate`), the form fields,
the locked scope after create, and the redirect to the new role's
detail. Duplicate is implemented as `createRole` with copied
permissions; no new mutation is introduced.

## Dependencies

- 04 roles-list-and-detail-read-only (the drawer chrome exists and
  parses the route shapes).
- 03 dashboard-graphql-documents-and-hooks (`useCreateRole`,
  `usePermissionCatalog`).
- 0001 core foundation: `createRole`.

## Scope

- Add the sibling route file at
  `apps/dashboard/src/routes/_app/$workspaceSlug/settings/roles/new.tsx`.
  When the active route is `/:workspaceSlug/settings/roles/new` (with
  optional `?scope=workspace|event` query parameter), render the
  drawer in Create mode:
  - Scope picker (Workspace / Event) — pre-selected from the `scope`
    query parameter when present; defaults to `workspace`. Locked once
    the scope is set (no inline editing).
  - Name input — 1–60 chars, required.
  - Description textarea — ≤500 chars, optional.
  - Permissions tab interactive from the start (the form treats the
    unsaved role as a fresh draft with the chosen permission set; Task 07
    owns the editor mechanics, but the form must support a permission
    selection at submit time).
  - Save submits
    `createRole(workspaceId, { scope, name, description, permissionKeys })`.
    On success, navigate to the newly created role's detail at
    `/:workspaceSlug/settings/roles/:newId` (route replace).
  - Discard navigates back to `/:workspaceSlug/settings/roles` (warn
    neutral confirm only if pending changes exist).
- Add the duplicate route file at
  `apps/dashboard/src/routes/_app/$workspaceSlug/settings/roles/$roleId/duplicate.tsx`.
  When the active route is
  `/:workspaceSlug/settings/roles/:sourceId/duplicate`, render the
  drawer in Create mode pre-filled from the source role
  (resolved by `:sourceId`):
  - Source role must not be deleted. If it is, render an inline
    rejection state with copy "Restore this role before duplicating it."
    plus a link to the source role detail in restore-prompt mode (Task 10
    surfaces the Restore action).
  - Scope locked to the source's scope.
  - Name defaults to "{source.name} (copy)" with collision-avoiding
    suffixing when a non-deleted role of the same name already exists
    in the same `(workspace_id, scope)`. The user can edit before submit.
  - Description defaults to the source's description.
  - Permissions default to the source's current permission set.
  - Save submits
    `createRole(workspaceId, { scope, name, description, permissionKeys })`.
    On success, navigate to the new role's detail.
- Trigger affordances:
  - The "Create role" page header button (placeholder in Task 04)
    navigates to `/:workspaceSlug/settings/roles/new?scope=<activeScopeTab>`.
  - The "Duplicate role" drawer header button navigates to
    `/:workspaceSlug/settings/roles/:currentRoleId/duplicate`.
- Error mapping (per Task 03's error mapper):
  - `role_name_taken` → field error on name.
  - `role_name_invalid` → field error on name.
  - `role_description_too_long` → field error on description.
  - `role_permission_key_unknown` / `role_permission_key_duplicate` /
    `role_permission_key_wrong_scope` → inline toggle warning +
    form-level toast.
  - `permission_denied` → destructive toast.
  - Unknown → destructive toast.

## Non-scope

- Editing existing custom role name/description — Task 06.
- Editing existing custom role permissions — Task 07.
- Delete / restore — Task 10.
- Assign user — Task 09.
- New mutations. Duplicate is `createRole` with copied permissions.
- Duplicating a deleted role — explicitly rejected per spec.
- Promoting Admin or other non-Owner callers to create roles — Owner-only
  in MVP.

## Owner-role duplication

Duplicating the Owner system workspace role is **allowed** in MVP per
the spec's validation rules — the duplicate becomes a custom workspace
role with the Owner's full permission set, but it is not the Owner
system role (`key = 'owner'` is unique to the seeded system role and
the duplicate is created through `createRole` with `isSystem = false`).
For custom roles in persistence, `key` remains `null` in MVP; do not
generate a custom role key.

This is the existing 0001 behavior and 0007 does not restrict it. The
spec's Open Question on whether to add an Owner-duplication guard is
**not** resolved here; the dashboard surfaces the same Duplicate role
button it surfaces for any other role, and the Owner-duplicate path is
reachable only by an Owner caller because `workspace.roles.create` is
Owner-only in MVP.

## Implementation Notes

- The collision-avoiding suffix logic for Duplicate should iterate the
  source name with " (copy)", " (copy 2)", " (copy 3)", … until a free
  name is found among non-deleted roles in the same `(workspace_id,
  scope)`. The backend will still reject duplicates by uniqueness, so
  client-side suffixing is a UX nicety, not authoritative.
- The scope picker is locked after create; this is implicit because
  `updateRole` does not accept `scope`. Locking on the form prevents an
  obviously invalid user action.
- The form does not require selecting a permission set at create; the
  backend allows an empty initial set per spec (the role has no
  assignments at create time).
- Duplicate uses `createRole`; it does not introduce a duplicate-specific
  mutation. The result is `isSystem = false`; workspace-scope sources create
  workspace-scoped custom roles and event-scope sources create event-scoped
  custom roles.
- The redirect on success uses TanStack Router's `replace: true` so
  the back button does not return to the dead
  `/:workspaceSlug/settings/roles/new` or
  `/:workspaceSlug/settings/roles/:sourceId/duplicate` URL.

## Likely Files / Modules

- `apps/dashboard/src/routes/_app/$workspaceSlug/settings/roles/new.tsx`
  (new — create-mode route)
- `apps/dashboard/src/routes/_app/$workspaceSlug/settings/roles/$roleId/duplicate.tsx`
  (new — duplicate-mode route, reads `$roleId` as the source)
- `apps/dashboard/src/modules/workspaces/roles/components/role-create-drawer-content.tsx`
  (new — shared drawer content composition for create and duplicate)
- `apps/dashboard/src/modules/workspaces/roles/components/role-create-form.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/roles/lib/duplicate-name-suffix.ts`
  (new — collision-avoiding suffix helper)
- `apps/dashboard/src/modules/workspaces/roles/components/roles-list-page.tsx`
  (wire "Create role" button to navigate to
  `/:workspaceSlug/settings/roles/new?scope=…`)

## Acceptance Criteria

- A user with `workspace.roles.create` can create a custom role in
  either scope; `role.created` activity row is recorded server-side with
  `scope` in metadata.
- Duplicate role opens the drawer in Create mode with the source's
  permissions pre-filled and scope locked.
- Duplicate role pre-fills the name with " (copy)" suffix, collision-
  avoiding.
- Duplicating a soft-deleted role renders the rejection state with copy
  directing the user to restore first; no mutation fires.
- The scope picker is locked after create.
- Save submits `createRole` with the chosen fields; on success the
  drawer routes to the new role's detail at
  `/:workspaceSlug/settings/roles/:newId` (replace).
- Error codes are mapped to the documented `roles.errors.*` keys.

## Test Expectations

Per [operating-manual.md §13](../../dev/operating-manual.md) and
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), dashboard
tests are Vitest `*.test.ts` only: pure-logic helpers, hooks, decision
helpers, and error mapping co-located beside the helper. Do not add
`*.test.tsx`, React Testing Library, jsdom, route integration tests, or
MSW. Destructive-safety, security-gating, and partial-failure recovery
verification happens in the preview workflow.

- **Vitest unit (logic only — covered by Task 13)**:
  - Duplicate name suffix helper: returns " (copy)" / " (copy 2)" /
    " (copy 3)" / … given the source name and existing names in the
    same `(workspace_id, scope)`.
  - Create-mode form initial-values helper: returns
    `{ scope, scopeLocked, name, description, permissionKeys }` from
    optional `scope` query and optional source role.
  - Duplicate-deleted-role gate: returns the rejection state for a
    soft-deleted source.
  - `useCreateRole` error mapper: `role_name_taken`,
    `role_name_invalid`, `role_description_too_long`,
    `role_permission_key_unknown` / `_duplicate` / `_wrong_scope`,
    `permission_denied`, unknown.
- **Manual verification (preview workflow)**:
  - Duplicate role opens the drawer in Create mode with the source's
    permissions pre-filled, scope locked, name with " (copy)" suffix.
  - Duplicating a deleted role shows the rejection state with a link
    to Restore.
  - Save fires `createRole` and routes to the new role's detail.
- Backend coverage in 0001 (existing) and Task 12 for activity shape.

## Permission / Security Notes

- Backend authorization is mandatory: `createRole` enforces
  `workspace.roles.create` regardless of UI state. The mutation is
  Owner-only in MVP.
- Workspace isolation is enforced server-side: the role is created in
  the active workspace as derived from a verified membership context.
- Permission checks fail closed.
- The custom event-role permission validator on the backend rejects
  workspace administration, member management, and role-management keys
  on event-scope roles. The UI hides those rows entirely so they are
  unreachable.
- Frontend permission gating is convenience only.
- Privilege escalation risks: in MVP, role mutations are Owner-only and
  Owners hold every catalog key, so there is no actor-exceeds-self
  scenario. The spec notes that if non-Owner callers ever gain role
  mutation access, a "cannot exceed caller's permission set" guard may
  be needed; the dashboard does not pre-implement it.

## Activity Logging Notes

- `role.created` — target: `role`. Metadata follows the existing backend
  activity contract and records role identity, scope, custom-role state,
  workspace id, name, and initial permission count.
  This is recorded server-side by `createRole` for both create and
  duplicate.
- The dashboard does not write activity directly.
- Activity metadata must never include raw tokens, hashes, raw URLs,
  storage keys, passwords, or secrets.

## Handoff Notes

- Task 06 makes the existing custom-role Overview inputs editable.
- Task 07 wires the Permissions editor.
- Task 11 finalizes the locale strings.
- Task 13 covers the assertion set above.
