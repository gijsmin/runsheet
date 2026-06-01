# 08. Assigned users tab

## Goal

Render the Assigned users tab inside the role detail drawer: list of
assigned workspace memberships (workspace-scope roles), event memberships
(event-scope roles), and open pending invitations (workspace-scope
roles). Pagination via cursor connection. Row navigation to the member
drawer in 0006.

## Context

[0007-workspace-roles-and-permissions.md §Assigned users tab](../../specs/0007-workspace-roles-and-permissions.md)
specifies the list shape, the pagination model, and the navigation
target URL shapes (shared with
[0006-workspace-members-and-invitations.md](../../specs/0006-workspace-members-and-invitations.md)).
This task finalizes the read-only list from Task 04 with row click
navigation and pagination wiring. The Assign user sub-dialog lands in
Task 09.

## Dependencies

- 04 roles-list-and-detail-read-only (Assigned users tab exists in
  read-only mode with pagination scaffolding).
- 03 dashboard-graphql-documents-and-hooks
  (`useRoleAssignedMembers`, `useRoleAssignedEventMemberships`,
  `useRoleAssignedInvitations`).
- 0006 workspace-members-and-invitations: the member detail child
  routes (`/:workspaceSlug/members/:workspaceMembershipId` for active
  members; `/:workspaceSlug/members/invitations/:invitationId` for
  pending invitations).

## Scope

- For workspace-scope roles:
  - Header: "Assigned users ({count})". Count is the role's
    `assignedMemberCount` minus any deduplication concerns (the spec
    treats counts as additive: member count + open invitation count).
  - Main list of `WorkspaceMember` rows backed by
    `Role.assignedMembers`. Each row: avatar, name, email, "Workspace"
    pill.
  - Sub-list (collapsible or appended below the main list) of open
    pending invitations bound to this role, backed by
    `Role.assignedInvitations`. Each row: avatar fallback (initials
    from the email), email, "Pending invite" badge.
- For event-scope roles:
  - Header: "Assigned users ({count})". Count is the role's
    `assignedMemberCount`.
  - List of `EventMembership` rows backed by
    `Role.assignedEventMemberships`. Each row: workspace member avatar /
    name / email + event name + date range + "Event" pill.
- "+ Assign user" trigger logic: Task 04 renders the disabled placeholder
  element. This task (08) **unhides and re-enables** the element based
  on the role's state and the viewer's permissions. Task 09 wires the
  actual click handler that opens the sub-dialog.
  - Hidden when the role is soft-deleted (`isDeleted = true`).
  - Hidden when the viewer lacks the relevant membership-mutation
    permission: `workspace.members.update` for workspace-scope roles;
    `event.members.manage` on at least one event in the workspace for
    event-scope roles.
  - Otherwise the element is visible but its click handler is still a
    placeholder until Task 09 lands.
- Pagination via cursor connection. "Load more" at the bottom of each
  list triggers the next page. `pageInfo.hasNextPage` exposed.
- Row click navigates to the member drawer in 0006:
  - Active member rows → `/:workspaceSlug/members/:workspaceMembershipId`.
  - Pending-invitation rows →
    `/:workspaceSlug/members/invitations/:invitationId`.
  - Event membership rows →
    `/:workspaceSlug/members/:workspaceMembershipId` (open the member
    drawer on the workspace member behind the event membership; the
    spec mandates routing through the member drawer rather than
    introducing a separate event-member drawer).
- Closing the role drawer happens automatically when the route changes
  to `/:workspaceSlug/members/…` — the user has left the
  `/:workspaceSlug/settings/roles/…` route subtree, so the role drawer
  child route unmounts on navigation.
- Loading: row skeletons; load-more button shows a disabled spinner
  state.
- Empty state: "No users assigned yet." (`roles.detail.assignedUsers.empty`).
- Error: in-drawer `AlertMessage` with retry.

## Non-scope

- The Assign user sub-dialog — Task 09.
- The actual assign action — Task 09 calls 0006 mutations.
- The member detail drawer — owned by 0006.
- Permission catalog rendering — Task 07.
- Delete / restore — Task 10.

## Implementation Notes

- Reuse the avatar / status badge components from 0006 to keep visual
  parity.
- Row navigation should use TanStack Router `<Link>` with the
  path-based member drawer routes documented in 0006; do not navigate
  programmatically.
- For event-scope roles, the underlying `EventMembership` row exposes
  both the workspace member's identity and the event identity. Sort the
  list by event name then member name for stable pagination (per Task 02's
  list helper).
- For pending-invitation rows on workspace-scope roles, the row shows
  the invitation's email and the "Pending invite" badge. The avatar is
  initials-based; never expose tokens or links.
- The pagination implementation matches 0006's activity-feed pagination
  pattern.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/roles/components/role-detail-assigned-users-tab.tsx`
  (extend with row click navigation and pagination)
- `apps/dashboard/src/modules/workspaces/roles/components/assigned-member-row.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/roles/components/assigned-event-membership-row.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/roles/components/assigned-invitation-row.tsx`
  (new)

## Acceptance Criteria

- Workspace-scope role detail renders assigned members (with avatar,
  name, email, "Workspace" pill) plus a sub-list of open pending
  invitations (with email, "Pending invite" badge).
- Event-scope role detail renders assigned event memberships (with
  member identity, event name, date range, "Event" pill).
- Pagination via cursor connection: "Load more" appends next page.
- Row click navigates to the member drawer using the documented URL
  shapes; the role drawer closes automatically.
- Empty state copy resolves to `roles.detail.assignedUsers.empty`.
- The "+ Assign user" button is hidden when the role is soft-deleted
  (placeholder for Task 09 to wire the dialog).
- Loading and error states render correctly.

## Test Expectations

Per [operating-manual.md §13](../../dev/operating-manual.md) and
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), dashboard
tests are Vitest `*.test.ts` only: pure-logic helpers, hooks, decision
helpers, and error mapping co-located beside the helper. Do not add
`*.test.tsx`, React Testing Library, jsdom, route integration tests, or
MSW. Destructive-safety, security-gating, and partial-failure recovery
verification happens in the preview workflow.

- **Vitest unit (logic only — covered by Task 13)**:
  - Assigned-user row → member-drawer URL helper: returns the
    documented path-based URL for active members
    (`/:workspaceSlug/members/:workspaceMembershipId`), pending
    invitations
    (`/:workspaceSlug/members/invitations/:invitationId`), and event
    memberships (`/:workspaceSlug/members/:workspaceMembershipId`).
  - "+ Assign user" enable helper: returns visibility / enabled state
    from `{ roleDeleted, roleScope, viewerHasMembersUpdate,
    viewerHasAnyEventMembersManage }`.
- **Manual verification (preview workflow)**:
  - Workspace-scope role detail renders members + pending invitations.
  - Event-scope role detail renders event memberships.
  - Row click navigates to the correct member-drawer URL.
  - "Load more" appends the next page.
  - Empty state copy renders for a role with no assignments.

## Permission / Security Notes

- Backend authorization is mandatory: the three paginated SDL fields
  enforce `workspace.roles.view` via the parent `Role`. Field reads do
  not bypass.
- Workspace isolation is enforced server-side. Custom roles never leak
  across workspaces; system roles are global but the assignment lists
  are scoped to the active workspace.
- Permission checks fail closed.
- Activity metadata denylist applies indirectly through invitations:
  invitation rows expose only identity (email), the role, and the
  invited_at / expires_at timestamps. Never tokens or hashes.
- The dashboard never trusts the parsed path id for authorization;
  active members and pending invitations use separate path namespaces
  in 0006 (`/members/:workspaceMembershipId` vs.
  `/members/invitations/:invitationId`), and the backend re-derives
  the workspace from a verified membership context on every read.

## Activity Logging Notes

- Read-only surface. No activity rows are written by this task.

## Handoff Notes

- Task 09 wires the Assign user sub-dialog into the placeholder button.
- Task 11 finalizes locale strings for empty states and counts.
- Task 13 covers the assertion set above.
