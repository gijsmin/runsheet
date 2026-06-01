# 04. Members list page

## Goal

Replace the `/:workspaceSlug/members` placeholder from 0002 with the real
members list page: a unified view of active members plus pending invitations,
filter row, default sort, permission-aware row actions, and a mobile layout.
Row click navigates to the member detail child route
(`/:workspaceSlug/members/:workspaceMembershipId` for active members;
`/:workspaceSlug/members/invitations/:invitationId` for pending invitations);
the drawer content ships in Task 06.

## Context

[0006-workspace-members-and-invitations.md §Members list page](../../specs/0006-workspace-members-and-invitations.md)
specifies the table columns (Member, Workspace Role, Event Access, Status),
the filter row (search, role, status, event access), the default sort
(active members alphabetical by name, pending invitations grouped at the
bottom in invite-time descending order), and the path-based child routes
(`/:workspaceSlug/members/:workspaceMembershipId` for active rows;
`/:workspaceSlug/members/invitations/:invitationId` for pending rows). The
list page is a TanStack Router layout route that stays mounted while the
detail child route renders the drawer overlay. The list merges results
client-side from `workspaceMembers` and `workspaceInvitations` (both ship
in Task 03).

## Dependencies

- 03 dashboard-graphql-documents-and-hooks.
- 0002 dashboard shell and workspace navigation (workspace boundary and
  placeholder route).

## Scope

- Replace the placeholder file at
  `apps/dashboard/src/routes/_app/$workspaceSlug/members.tsx` with the
  members list page.
- Page chrome: workspace shell from 0002. Breadcrumb:
  `{workspace name} > Workspace > Members`.
- Page header: title `members.list.title`, subtitle `members.list.subtitle`,
  right-side "Invite member" primary button (hidden without
  `workspace.members.invite`). The button itself opens the dialog from
  Task 05; this task wires the trigger and the empty handler stub.
- Filter row:
  - Search input (matches name or email substring, case-insensitive). `/`
    keyboard hint focuses the search input.
  - Role dropdown (All / individual workspace roles, hydrated from the
    existing `roles` query for the active workspace, scope = `workspace`).
  - Status dropdown (All / Active / Pending invite). Does **not** include
    Disabled.
  - Event access dropdown (All / All events / Specific events / No event
    access).
- Table columns:
  - **Member** — `EntityAvatar` (initials fallback) + name + secondary
    email + a "You" pill on the current user's row.
  - **Workspace Role** — colored dot + role name + tertiary "via {role}
    role" copy.
  - **Event Access** — small color-swatch group + label "All events" /
    "{n} specific events" / "No event access". For pending invitations,
    render a muted "—" (no event access prediction in MVP — pending
    invitations carry no `event_memberships` and predicting from the
    invited role is out of scope).
  - **Status** — colored dot + label "Active" or "Pending invite".
- Default sort: active members alphabetical by name, pending invitations
  grouped at the bottom in invite-time descending order.
- Row click navigates to the detail child route via TanStack Router
  `<Link>`. Active member rows navigate to
  `/:workspaceSlug/members/:workspaceMembershipId`. Pending invitation
  rows navigate to
  `/:workspaceSlug/members/invitations/:invitationId`. Closing the drawer
  routes back to `/:workspaceSlug/members` (the parent layout route) and
  preserves the active filters and scroll because the list page never
  unmounted.
- Loading: table skeleton rows.
- Empty: not applicable — the creator is always a member.
- No-results: localized "No members match these filters." with a "Reset
  filters" action.
- Error: page-level `AlertMessage` with retry.

## Non-scope

- The drawer content — owned by Tasks 06–09.
- Invite member dialog — owned by Task 05.
- Disabled status, "Last active" column, copy invite link, or other items
  listed under [Non-Goals / Out of Scope](../../specs/0006-workspace-members-and-invitations.md#non-goals--out-of-scope).
- Mobile sheet implementation for the drawer (the drawer itself is in
  Task 06). Mobile **filter** behavior lives here.

## Implementation Notes

- Use the existing dashboard `DataTable` and filter primitives. Mobile
  collapses to the DataTable mobile-list layout from recent shared changes.
- Fire `useWorkspaceMembers` and `useWorkspaceInvitations` concurrently and
  merge results into a single virtual list with a stable identity per row.
- For the role dropdown, use the minimal workspace role-options hook
  introduced by Task 03. This hook is owned by 0006 because the
  members/invitations surface needs it for filters and role selects; 0007
  can later reuse or extend the same hook for full roles management. Avoid
  making 0006 depend on 0007's `useRoles` hook. The role filter reads
  through `Query.roles` which is gated by `workspace.roles.view`
  server-side; when the viewer lacks that permission (Viewer / Event
  Creator / Guestlist Manager / Check-in Staff hold `workspace.members.view`
  but not `workspace.roles.view`), the role filter must gracefully fall
  back to a disabled "All roles" select with a tooltip helper rather than
  surfacing a permission-denied error. Backend remains authoritative.
- Status filter must hide the "Disabled" option entirely — the spec is
  explicit that Disabled does not exist in MVP.
- Event access filter buckets:
  - All events: `eventAccessSummary.allEvents = true`.
  - Specific events: `eventAccessSummary.allEvents = false` AND
    `specificEventCount > 0`.
  - No event access: `eventAccessSummary.allEvents = false` AND
    `specificEventCount = 0`.
- Default sort is required for parity across implementations; document
  ordering as part of the assertion set in Task 12.
- The drawer trigger must navigate via TanStack Router `<Link>` (not
  imperative `navigate()`), so the parent layout route stays mounted and
  list filters / scroll are preserved automatically.
- The list page becomes a layout route (`apps/dashboard/src/routes/_app/$workspaceSlug/members.tsx`
  → renders header, filters, table, and an `<Outlet />` for the detail
  drawer child route). The bare `/:workspaceSlug/members` path renders an
  index child that mounts no drawer overlay.

## Likely Files / Modules

- `apps/dashboard/src/routes/_app/$workspaceSlug/members.tsx` (replace
  placeholder)
- `apps/dashboard/src/modules/workspaces/members/components/members-list-page.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/members/components/members-table.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/members/components/members-filters.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/members/components/member-row.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/members/components/invitation-row.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/members/components/event-access-summary-cell.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/members/hooks/use-members-list.ts`
  (new — orchestrates the merge + filters)

## Acceptance Criteria

- The list renders active members from `workspace_memberships` (status
  active) and pending invitations from `workspace_invitations` (open and
  unexpired) as a unified, sorted list.
- Search, role, status, and event-access filters narrow the list as
  specified.
- Status filter exposes only Active and Pending invite. Disabled is absent.
- The "Last active" column is omitted.
- Row click navigates to the path-based child route. Active rows
  navigate to `/:workspaceSlug/members/:workspaceMembershipId`; pending
  rows navigate to `/:workspaceSlug/members/invitations/:invitationId`.
- "Invite member" button is hidden without `workspace.members.invite`.
- No-results state renders the reset-filters action.
- Loading state renders table skeletons.
- Error state renders a retryable `AlertMessage`.
- Mobile breakpoints render the DataTable mobile-list layout.

## Test Expectations

Per [operating-manual.md §13](../../dev/operating-manual.md) and
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), dashboard
tests are Vitest `*.test.ts` only: pure-logic helpers, hooks, decision
helpers, and error mapping co-located beside the helper. Do not add
`*.test.tsx`, React Testing Library, jsdom, route integration tests, or
MSW. Destructive-safety, security-gating, and partial-failure recovery
verification happens in the preview workflow.

- Backend (none) — coverage in Task 11.
- **Vitest unit (logic only — covered by Task 12)**:
  - Sort comparator: active members alphabetical by name, pending
    invitations grouped at the bottom in invite-time descending order.
  - Search predicate: case-insensitive substring match on name and
    email.
  - Role-id filter predicate.
  - Event-access bucket helper (`allEvents` / `specific` / `none`).
  - Pending-invitation row Event Access cell helper returns muted `—`.
  - Role-filter degrade helper: returns disabled "All roles"
    descriptor when the viewer lacks `workspace.roles.view`.
- **Manual verification (preview workflow)**:
  - Active + pending rows render together; status filter limits to
    Active or Pending invite; Disabled is absent.
  - Row click navigates to `/members/:workspaceMembershipId` or
    `/members/invitations/:invitationId`.
  - "Invite member" hidden without `workspace.members.invite`.
  - No-results state renders the reset-filters action.
  - Mobile breakpoints render the DataTable mobile-list layout.
- `pnpm --filter @runsheet/dashboard typecheck` passes.

## Permission / Security Notes

- Backend authorization is mandatory: `workspaceMembers` and
  `workspaceInvitations` are permission-checked server-side under
  `workspace.members.view`. The frontend gate is convenience only.
- Workspace isolation is enforced server-side. The slug is a routing
  convenience; the backend re-derives the workspace from a verified
  membership context. The path id (workspace membership id or invitation
  id) is never trusted for authorization — it is an opaque identifier
  in a parsed URL segment, re-verified against the active workspace
  server-side.
- Permission checks fail closed.
- Activity metadata denylist applies to anything surfaced from member
  rows; the list never renders raw tokens, hashes, raw URLs, storage keys,
  passwords, or secrets.
- The dashboard never logs GraphQL variables, member ids, or invitation
  ids ([operating-manual.md §11](../../dev/operating-manual.md)).

## Activity Logging Notes

- Read-only surface. No activity rows are written by this task. Activity
  consumed by the surface is owned by the existing mutations and the
  member-activity feed (Task 08).

## Handoff Notes

- Tasks 05 (invite dialog), 06 (drawer Details tab), 07 (event access
  editor), 08 (activity tab), 09 (remove member) hook into the list and
  drawer from this surface.
- Task 10 finalizes the locale catalog under `members.*`.
