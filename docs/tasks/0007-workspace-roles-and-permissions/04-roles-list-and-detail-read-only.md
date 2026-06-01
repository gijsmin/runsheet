# 04. Read-only roles list and role detail foundation

## Goal

Wire `/:workspaceSlug/settings/roles` with two scope tabs (Workspace roles,
Event roles), two groupings per tab (System, Custom), and the role detail
drawer's Overview, Permissions, and Assigned users tabs **in read-only
mode** for both system and custom roles. This unblocks Admin and Owner
viewers to browse the surface end-to-end before any role mutation lands.

## Context

[0007-workspace-roles-and-permissions.md §Roles list page](../../specs/0007-workspace-roles-and-permissions.md)
and §Role detail drawer specify the layout, the path-based child routes
(`/:workspaceSlug/settings/roles/:roleId` for the detail drawer, with
nested `/permissions` and `/assigned-users` tab segments; sibling
`/new` for create and `/:sourceId/duplicate` for duplicate), and the
read-only system-role state. The drawer pattern mirrors
[0006-workspace-members-and-invitations.md](../../specs/0006-workspace-members-and-invitations.md)
for consistency: the list page is a TanStack Router layout route that
stays mounted while the detail child route renders the drawer overlay.

## Dependencies

- 03 dashboard-graphql-documents-and-hooks.
- 0005 workspace-settings: Task 01 of 0005 introduces the
  `/:workspaceSlug/settings` layout route. Task 04 of 0007 mounts a
  sibling `roles` child route beneath it.

## Scope

- Add the roles surface as a sibling layout under the settings layout:
  - `apps/dashboard/src/routes/_app/$workspaceSlug/settings/roles.tsx`
    — list-page **layout route** (renders the list page chrome plus an
    `<Outlet />` for the detail drawer / create / duplicate child
    routes).
  - `apps/dashboard/src/routes/_app/$workspaceSlug/settings/roles/index.tsx`
    — the bare `/:workspaceSlug/settings/roles` render (no drawer
    overlay).
  - `apps/dashboard/src/routes/_app/$workspaceSlug/settings/roles/$roleId.tsx`
    — role detail drawer layout (renders the drawer chrome plus an
    `<Outlet />` for the tab content). Task 05 lands `new.tsx` and
    `$roleId/duplicate.tsx` sibling routes.
  - `apps/dashboard/src/routes/_app/$workspaceSlug/settings/roles/$roleId/index.tsx`
    — default render → Overview tab content (read-only in this task).
  - `apps/dashboard/src/routes/_app/$workspaceSlug/settings/roles/$roleId/permissions.tsx`
    — Permissions tab content (read-only in this task). Task 07 makes
    it editable.
  - `apps/dashboard/src/routes/_app/$workspaceSlug/settings/roles/$roleId/assigned-users.tsx`
    — Assigned users tab content (read-only list + pagination in this
    task). Tasks 08–09 extend.
- Page chrome: workspace shell from 0002. Breadcrumb
  `{workspace name} > Workspace > Roles & permissions`.
- Page header: title `roles.list.title` ("Roles & permissions"), subtitle
  `roles.list.subtitle`. Right side: "Create role" primary button (hidden
  without `workspace.roles.create`; the actual create flow lands in
  Task 05 — this task wires the button to a no-op placeholder handler).
- Scope tabs (pill variant): **Workspace roles** ({count}) · **Event
  roles** ({count}). The active scope drives the `roles` query.
- Filter row: Search input, Sort dropdown (Name / Assigned users / Last
  updated), Type filter (All / System / Custom).
- Two grouped sections inside the active scope tab:
  - **System** — list of seeded system roles for the active scope.
    Always present (workspace: 6 seeds; event: 4 seeds per 0001).
  - **Custom** — list of non-deleted `isSystem = false` roles for the
    active workspace and scope. Empty-state CTA "Create role" when the
    section is empty.
- Row columns: role name + description, Type pill (System / Custom),
  Assigned users count (from `assignedMemberCount`), Permissions count
  rendered as "N of M" where M is computed at read time from the live
  permission catalog (see Task 07's denominator rule). Row click opens
  the role detail drawer at `/:workspaceSlug/settings/roles/:roleId`.
- Soft-deleted custom roles are hidden from the list by default.
- Role detail drawer at `/:workspaceSlug/settings/roles/:roleId` (and
  sibling routes `/new` and `/:sourceId/duplicate` which become
  functional in Task 05):
  - Header: role name (bold) + Type pill + Scope pill. Right: "Duplicate
    role" primary button (hidden without `workspace.roles.create`; the
    actual duplicate flow lands in Task 05); kebab menu placeholder
    (Task 10 adds Delete entry); close.
  - Meta row: assigned-user count · permission count · "Built-in role"
    badge for system roles. "Updated {date}" shows `updatedAt`. No actor
    attribution.
  - For system roles, render a top-of-tab info `AlertMessage` (info tone)
    "System role. Built-in permissions cannot be edited. Duplicate this
    role to customize access." with an inline "Duplicate role" button
    (wired to the Task 05 placeholder).
  - Tabs (pill variant): **Overview** · **Permissions** ({count}) ·
    **Assigned users** ({count}). Tabs are wired as nested child route
    segments (kebab-case): the bare `/:roleId` path renders the
    default Overview tab; `/permissions` and `/assigned-users` are
    explicit child segments. Each tab's `<Link>` resolves to the
    corresponding child path.
  - **Overview tab — read-only**:
    - Role name and description rendered as labels (not inputs) for
      system roles; rendered as read-only inputs (disabled in this task)
      for custom roles. Task 06 makes the custom-role inputs editable.
    - Details section table: Type, Scope, Permissions ("N of M enabled"),
      Assigned users ("N users"), Last updated, Status.
  - **Permissions tab — read-only**:
    - Search input + filter chips: **All / Enabled / Disabled** (no
      "Approval workflow", no "Sensitive").
    - "Expand all / Collapse all" controls.
    - Per category card (Workspace / Members / Roles / Events / Activity
      plus any future catalog categories): category title + "N of M
      enabled" + chevron. Expand reveals per-permission rows.
    - Per permission row: toggle (read-only — display state only) +
      permission name + helper copy from `Permission.description`.
    - Rows for permission keys not valid for the role's scope are hidden
      entirely.
    - System role state: every toggle renders with `aria-disabled="true"`
      and rows are not interactive.
    - Custom role state in this task: every toggle is **also**
      read-only. Task 07 wires editability.
  - **Assigned users tab — read-only**:
    - List body and pagination ship here (uses Task 03's paginated
      queries). Row navigation to the member drawer in 0006 ships here.
    - "+ Assign user" button **element** is rendered here as a
      placeholder: present in the DOM but disabled and with no click
      handler. Task 08 unhides / re-enables the button based on the
      role's deleted state and the viewer's permissions; Task 09 wires
      the click handler that opens the sub-dialog. This three-step
      handoff keeps each task independently reviewable.
- Loading: list skeleton rows; drawer skeleton sections per tab.
- Empty Custom section: "No custom roles yet" with a "Create role" CTA
  (placeholder click in this task).
- No search results: `Empty` block with "No roles match this search."
  plus a "Clear search" action.
- Error: page-level `AlertMessage` with retry; mutation errors via
  destructive toast (no mutations fire in this task).

## Non-scope

- Mutation flows — Tasks 05–10 own them.
- Editable Overview inputs — Task 06.
- Editable Permissions toggles — Task 07.
- Assign user dialog — Task 09.
- Delete and restore — Task 10.
- i18n catalog — Task 11 (use placeholder English copy with `t()` calls
  keyed under `roles.*`).
- Backend changes.

## Implementation Notes

- The catalog denominator M for the Permissions count must come from the
  live `permissionCatalog` query. For event-scope roles, M counts only
  event-scoped keys. For workspace-scope roles, M counts every catalog
  key. Implement this in a shared helper (`role-permission-count.ts` or
  similar) inside the roles module — do not duplicate it across the row
  cell and the drawer details table.
- The `$roleId.tsx` route loader is a thin lookup; treat ids that do
  not resolve to a non-deleted role in the active workspace (or a
  system role of any workspace) as "Role not found" and render the
  empty drawer state. Never trust the parsed path id for
  authorization — the backend re-derives.
- Do not add a new root `role(id)` query for this lookup unless a future
  spec update explicitly approves it. Use `Query.roles(workspaceId, scope,
  includeDeleted)` from Task 03 and select the active drawer role
  client-side.
- Catalog order is canonical: per spec, do not sort permissions
  client-side. Default category order: `workspace`, `members`, `roles`,
  `events`, `activity` plus any future catalog categories in catalog
  order.
- Assigned users tab navigation in 0006 uses the path-based child
  routes documented in the spec:
  - active rows → `/:workspaceSlug/members/:workspaceMembershipId`
  - pending-invitation rows →
    `/:workspaceSlug/members/invitations/:invitationId`
- The "+ Assign user" button is **hidden** when the target role is
  soft-deleted (`isDeleted = true`). Deleted roles cannot receive new
  assignments. (Restore-first is enforced by Task 10's restore flow.)

## Likely Files / Modules

- `apps/dashboard/src/routes/_app/$workspaceSlug/settings/roles/index.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/roles/components/roles-list-page.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/roles/components/role-row.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/roles/components/scope-tabs.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/roles/components/role-detail-drawer.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/roles/components/role-detail-header.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/roles/components/role-detail-overview-tab.tsx`
  (new — read-only in this task)
- `apps/dashboard/src/modules/workspaces/roles/components/role-detail-permissions-tab.tsx`
  (new — read-only in this task)
- `apps/dashboard/src/modules/workspaces/roles/components/role-detail-assigned-users-tab.tsx`
  (new — read-only in this task)
- `apps/dashboard/src/modules/workspaces/roles/lib/role-permission-count.ts`
  (new — shared denominator helper)
- `apps/dashboard/src/modules/workspaces/roles/hooks/use-role-drawer-state.ts`
  (read the active route params and the active child segment to drive
  drawer mounting and tab selection)

## Acceptance Criteria

- `/:workspaceSlug/settings/roles` renders behind the workspace boundary
  and the settings layout.
- Workspace roles and Event roles scope tabs render with seed roles plus
  any non-deleted custom roles for the active workspace.
- Row columns render name, description, Type pill, Assigned users count,
  and "N of M" permission count using the live catalog denominator.
- Row click navigates to `/:workspaceSlug/settings/roles/:roleId`; the
  drawer overlays the list because the list is a layout route that
  stays mounted.
- Drawer Overview tab renders the role overview and details table
  read-only in this task.
- Drawer Permissions tab renders the catalog grouped by category with
  filter chips (All / Enabled / Disabled), Expand all / Collapse all,
  and read-only toggles. No "Approval workflow" or "Sensitive" chips.
- System roles render every editable control disabled. Only the
  Duplicate role placeholder is reachable.
- Drawer Assigned users tab renders the list with cursor pagination and
  row navigation to the member drawer in 0006.
- "+ Assign user" button is hidden when the role is soft-deleted.
- Loading, empty, no-results, and error states render per spec.
- No new root role-detail query and no new permission checks are introduced.
- All copy resolves through `roles.*` namespace stubs (Task 11 finalizes
  the catalog).

## Test Expectations

Per [operating-manual.md §13](../../dev/operating-manual.md) and
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), dashboard
tests are Vitest `*.test.ts` only: pure-logic helpers, hooks, decision
helpers, and error mapping co-located beside the helper. Do not add
`*.test.tsx`, React Testing Library, jsdom, route integration tests, or
MSW. Destructive-safety, security-gating, and partial-failure recovery
verification happens in the preview workflow.

- **Vitest unit (logic only — covered by Task 13)**:
  - Role-permission-count denominator helper computes M from the live
    catalog filtered by role scope.
  - Roles list type filter predicate (system / custom / all).
  - Roles list search predicate (case-insensitive substring on name).
- **Manual preview check (security gating — covered by Task 13)**:
  across Overview, Permissions, and Assigned users tabs, every
  editable control on a system role is `aria-disabled="true"` and
  fires no mutation; only Duplicate role is actionable. Holds
  regardless of caller permissions — system-role immutability is a
  data-decision, not a permission gate.
- **Manual verification (preview workflow)**:
  - Roles list renders System and Custom sections per scope tab.
  - Type filter narrows by system / custom; search narrows by name.
  - Row click navigates to `/settings/roles/:roleId`; deep-linking
    with `/settings/roles/:roleId/permissions` opens directly on the
    Permissions tab.
  - "+ Assign user" hidden for soft-deleted roles.
- Backend coverage in Task 12.

## Permission / Security Notes

- Backend authorization is mandatory: `roles` and `permissionCatalog`
  queries enforce `workspace.roles.view` and `workspace.permissions.view`
  server-side. The frontend gate is convenience only.
- Workspace isolation is enforced server-side: custom roles never leak
  across workspaces.
- Permission checks fail closed.
- The dashboard's permission-aware rendering (hiding "Create role" /
  "Duplicate role" / "Delete role" / Assign user / toggles) is
  convenience only.
- Activity metadata denylist applies to the assigned-invitations
  pagination — the rendered row exposes only the email, role, and
  identity from the SDL projection. No tokens, hashes, or other
  secrets.

## Activity Logging Notes

- Read-only surface. No activity rows are written by this task.

## Handoff Notes

- Tasks 05–10 wire the mutation flows on top of this read-only
  foundation.
- Task 13 covers the assertion set above.
- Task 11 finalizes the `roles.*` locale catalog.
