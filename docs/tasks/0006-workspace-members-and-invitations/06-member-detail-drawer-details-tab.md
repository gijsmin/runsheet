# 06. Member detail drawer — Details tab

## Goal

Render the member detail drawer as a TanStack Router child route of the
members list page. Two sibling paths cover the two row kinds:
`/:workspaceSlug/members/:workspaceMembershipId` for active members and
`/:workspaceSlug/members/invitations/:invitationId` for pending invitations.
Land the Details tab content for active workspace members (workspace role
card + meta) plus the invitation-summary card for pending invitation
detail. Owner / last-owner / self-target read-only states are correctly
surfaced. Activity tab for active members and event access editor are
separate tasks; the drawer chrome ships here. Pending invitation detail shows
the invitation summary and invite actions only in MVP.

## Context

[0006-workspace-members-and-invitations.md §Member detail drawer](../../specs/0006-workspace-members-and-invitations.md)
documents the drawer chrome (header, meta, tabs, footer), the workspace
role select with last-owner / Owner-target / self-target rules, and the
swapped invitation-summary card for pending rows. The drawer uses the
child-route overlay pattern shared with
[0007-workspace-roles-and-permissions.md](../../specs/0007-workspace-roles-and-permissions.md):
the list page is the layout route, the detail drawer is a child route,
and tabs are themselves nested child routes (kebab-case path segments).

## Dependencies

- 04 members-list-page (the layout route exists and rows navigate to the
  detail child routes).
- 03 dashboard-graphql-documents-and-hooks (`useWorkspaceMember`,
  `useUpdateWorkspaceMemberRole`).
- 0001 core foundation: `updateWorkspaceMemberRole`.

## Scope

- Add two sibling child routes under the members list layout:
  - `apps/dashboard/src/routes/_app/$workspaceSlug/members/$workspaceMembershipId.tsx`
    (drawer layout for active members; renders the drawer chrome and an
    `<Outlet />` for the tab content).
  - `apps/dashboard/src/routes/_app/$workspaceSlug/members/$workspaceMembershipId/index.tsx`
    (default render → Details tab content).
  - `apps/dashboard/src/routes/_app/$workspaceSlug/members/invitations/$invitationId.tsx`
    (drawer layout for pending invitations).
  - `apps/dashboard/src/routes/_app/$workspaceSlug/members/invitations/$invitationId/index.tsx`
    (default render → invitation-summary content).
- The active-member drawer at `/:workspaceSlug/members/:workspaceMembershipId`
  renders the workspace role card, meta row, and tab pills. Default tab
  (index) is Details. Task 08 lands the sibling `/activity` child for the
  Activity tab for active members.
- The pending-invitation drawer at
  `/:workspaceSlug/members/invitations/:invitationId` renders the
  invitation-summary card with row actions. Default tab is the
  invitation summary. It does not render a full Activity tab in MVP because
  the approved backend contract exposes `WorkspaceMember.activity`, not
  `WorkspaceInvitation.activity`.
- Drawer mounting:
  - When the child route is active, the drawer renders an overlay on
    top of the (still-mounted) list page.
  - Closing the drawer (Close button, Escape key, or back navigation)
    routes back to `/:workspaceSlug/members` — the parent layout — and
    preserves filters / scroll because the list never unmounted.
  - When the URL points at an id that does not resolve to a workspace
    membership or invitation in the active workspace, the drawer
    renders a generic "Member not found" empty state inside the drawer
    overlay. The list remains visible behind.
- Drawer header:
  - Avatar (initials fallback) + name + "(You)" suffix when the active
    user is the target.
  - Active status badge for active members; "Pending invite" badge for
    invitation rows.
  - Kebab menu (Remove member action lives in Task 09; this task adds the
    kebab affordance and wires hidden states).
  - Close button routes back to `/:workspaceSlug/members` (the parent
    layout route).
- Meta row:
  - Active members: "Joined {date}". The "Last active" line is omitted
    per spec.
  - Pending invitations: "Invited {date}" and "Expires {date}".
- Tabs (pill variant): active member drawers render **Details** ·
  **Activity** ({count}) wired as nested child route segments
  (kebab-case). The bare path renders Details; `/activity` is the
  explicit child segment for the active-member Activity tab. Pending
  invitation drawers render the invitation summary only in MVP unless a
  future spec adds a dedicated invitation-activity contract. This task ships
  the Details / summary tab; active-member Activity tab content ships in
  Task 08.
- **Details tab — active member**:
  - **Workspace role** card:
    - Role name (bold) + role description (muted, from `roles.description`)
      on the left.
    - Role select on the right. The select lists workspace-scope roles
      the caller is permitted to assign. Owner role entries are hidden when
      the caller is not Owner. The select is **disabled** when:
      - the viewer is the same user as the target (helper tooltip
        `members.detail.role.cannotChangeSelf`), or
      - the viewer lacks `workspace.members.update`.
    - Submitting a new role fires `updateWorkspaceMemberRole`. Map the
      error codes per Task 03's mapper: `role_invalid_scope` and
      `role_deleted` render as field-level errors on the role select;
      `last_owner_protected` and `owner_target_protected` render as
      destructive toasts with the canonical wording from the spec;
      `permission_denied` renders as a destructive toast.
  - **Event access** card placeholder slot — Task 07 fills it.
  - Footer placeholder slot — Task 09 fills the Remove member control.
- **Details tab — pending invitation**:
  - Invitation summary card: invited email, invited role, who invited (by
    actor user name), expiry. Row actions: **Resend invitation** and
    **Revoke invitation** (reuse Task 05's controls).
  - No Workspace role select.
  - No Event access card (invitations carry no event memberships).
- Loading: drawer skeleton sections.
- Error: in-drawer `AlertMessage` with retry.

## Non-scope

- Event access editor — Task 07.
- Member activity tab — Task 08.
- Remove member flow — Task 09.
- New mutations or new SDL.
- The members list page chrome — Task 04.

## Implementation Notes

- The drawer chrome is rendered by the route's layout component (the
  `$workspaceMembershipId.tsx` or `$invitationId.tsx` file). The list
  page renders the drawer via its own `<Outlet />` so the drawer
  overlays the list without the list unmounting. Do not mount one
  drawer per row from inside the list table.
- Use the `@runsheet/ui` `Drawer` (right-side) primitive with focus trap
  and Escape-to-close.
- Owner role hiding for non-Owner callers mirrors Task 05's invite-role
  filter; reuse the same Owner-caller computation helper.
- The role select on the caller's own row stays disabled regardless of
  `workspace.members.update`. The backend allows self-target role change
  in general (per spec) but the UI disables it to prevent accidental
  capability loss; the backend remains authoritative.
- The "(You)" pill matches the list rendering from Task 04.
- The kebab menu hosts only the "Remove member" action in Task 09. If the
  action is hidden (no permission, last Owner, or self target), the kebab
  itself should be hidden — no empty menu.
- Do not add a new root `workspaceMember(id)` query for this drawer unless
  a future spec update explicitly approves it. For direct-linked child
  routes, fetch the authorized members/invitations lists from Task 03 and
  resolve the selected active member or pending invitation client-side where
  possible. If the approved list/root fields are insufficient for detail
  content, mark that as a spec blocker rather than inventing a backend detail
  read field or root query.

## Likely Files / Modules

- `apps/dashboard/src/routes/_app/$workspaceSlug/members/$workspaceMembershipId.tsx`
  (new — drawer layout for active members)
- `apps/dashboard/src/routes/_app/$workspaceSlug/members/$workspaceMembershipId/index.tsx`
  (new — default render → Details tab content)
- `apps/dashboard/src/routes/_app/$workspaceSlug/members/invitations/$invitationId.tsx`
  (new — drawer layout for pending invitations)
- `apps/dashboard/src/routes/_app/$workspaceSlug/members/invitations/$invitationId/index.tsx`
  (new — default render → invitation-summary content)
- `apps/dashboard/src/modules/workspaces/members/components/member-detail-drawer.tsx`
  (new — shared drawer chrome and content composition)
- `apps/dashboard/src/modules/workspaces/members/components/member-detail-header.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/members/components/member-detail-details-tab.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/members/components/workspace-role-card.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/invitations/components/invitation-summary-card.tsx`
  (new)

## Acceptance Criteria

- Drawer opens whenever the active route is a member-detail child route
  (`/:workspaceSlug/members/:workspaceMembershipId` or
  `/:workspaceSlug/members/invitations/:invitationId` or any nested tab
  child); closing returns to `/:workspaceSlug/members` (the parent
  layout) and preserves filters and scroll.
- `/:workspaceSlug/members/:workspaceMembershipId` renders the active
  member content; `/:workspaceSlug/members/invitations/:invitationId`
  renders the invitation-summary content.
- An id that does not resolve to a workspace membership or invitation
  in the active workspace renders the "Member not found" empty state
  inside the drawer.
- Drawer header shows avatar, name, "(You)" suffix on self, status badge,
  kebab placeholder, and close button.
- Meta row reads "Joined {date}" for active members; "Invited {date}" and
  "Expires {date}" for pending invitations.
- Active-member tabs render Details (default at the bare path) and Activity
  (at the `/activity` sibling path). The Activity tab's `<Link>` resolves
  to the explicit child segment, not a query parameter. Pending invitation
  detail renders summary/actions only in MVP.
- Workspace role select is disabled on self, disabled without
  `workspace.members.update`, hides Owner option when caller is not Owner.
- Role change fires `updateWorkspaceMemberRole` and maps backend errors per
  the spec.
- Last-owner protection and Owner-target protection error states render
  the canonical wording from the spec.
- Loading and error states render correctly.

## Test Expectations

Per [operating-manual.md §13](../../dev/operating-manual.md) and
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), dashboard
tests are Vitest `*.test.ts` only: pure-logic helpers, hooks, decision
helpers, and error mapping co-located beside the helper. Do not add
`*.test.tsx`, React Testing Library, jsdom, route integration tests, or
MSW. Destructive-safety, security-gating, and partial-failure recovery
verification happens in the preview workflow.

- **Vitest unit (logic only — covered by Task 12)**:
  - Route-params discriminator (`parse-member-route`): returns
    `{ kind: 'active' | 'invitation' | 'not-found', id? }` for the
    drawer to switch content on.
  - `useUpdateWorkspaceMemberRole` error mapper: maps the documented
    codes to keys (`role_invalid_scope`, `role_deleted` →
    field-error; `last_owner_protected`, `owner_target_protected` →
    destructive toast with canonical sentence;
    `permission_denied` → destructive toast).
- **Manual preview check (security gating — covered by Task 12)**:
  - Last-Owner remove disabled: Owner target who is the only active
    Owner renders the Remove control disabled with canonical-sentence
    helper copy; click fires no mutation. (The Remove control itself
    ships in Task 09; this drawer task wires the surrounding
    helper-copy state.)
  - Self-target disabled controls: caller's own row disables the
    role select; click fires no mutation.
  - Owner-target role-select gating: a non-Owner caller on an
    Owner-system-role target cannot see the Owner option in the role
    select.
- **Manual verification (preview workflow)**:
  - Navigating to `/members/:workspaceMembershipId` opens the drawer
    on the Details tab; deep-linking to `/members/:id/activity` opens
    on the Activity tab.
  - Navigating to `/members/invitations/:invitationId` opens the
    pending invitation summary; no full pending-invitation Activity tab
    is exposed in MVP.
  - Drawer chrome, meta row, and tab pills render correctly.
- Backend tests (Task 11) cover the read shape.

## Permission / Security Notes

- Backend authorization is mandatory: `updateWorkspaceMemberRole` enforces
  `workspace.members.update`, last-owner protection, and Owner-target
  protection regardless of UI state. The UI mirrors but is not
  authoritative.
- Workspace isolation is enforced server-side: the drawer never trusts
  the path id for authorization. Active members and pending invitations
  use separate path namespaces (`/members/:workspaceMembershipId` vs.
  `/members/invitations/:invitationId`); the backend re-derives the
  workspace from a verified membership context and re-checks that the
  referenced id belongs to the active workspace.
- Permission checks fail closed.
- Last-owner protection: a workspace must always have at least one active
  Owner. UI copy paraphrases this canonical sentence; the backend
  rejection message uses the canonical sentence verbatim.
- Owner-target protection: member-management mutations targeting an
  Owner-system-role member require an Owner caller.
- Self-lockout prevention: the UI disables the role select on the caller's
  own row to prevent accidental capability loss; the backend remains
  authoritative.
- Activity metadata denylist applies to anything surfaced from the drawer.
- Any future invitation activity feed must be backend-authorized and scoped
  by invitation id plus active workspace membership context. Do not use a
  broad workspace activity query plus client-side filtering as a security
  boundary.

## Activity Logging Notes

- Successful role change writes `workspace.member_role_changed` with
  `{ role_id: { from, to } }` metadata using the canonical
  `{ field: { from, to } }` shape. This is owned by 0001 / the resolver.
- The dashboard does not write activity directly.

## Handoff Notes

- Task 07 mounts the event access editor into the placeholder slot.
- Task 08 fills the active-member Activity tab.
- Task 09 mounts the Remove member control into the footer placeholder slot.
- Task 12 covers the assertions above.
