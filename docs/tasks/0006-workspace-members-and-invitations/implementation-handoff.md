# Implementation Handoff

Date: 2026-05-15

## Scope Completed

- Added the read-only `WorkspaceMember.eventAccessSummary`,
  `WorkspaceMember.eventMemberships`, and `WorkspaceMember.activity`
  GraphQL fields.
- Added repository batch helpers and DataLoaders for event access and event
  memberships.
- Implemented the members list, invite dialog, member drawer, invitation
  drawer, event access editor, remove-member flow, and active-member activity
  tab.
- Added `members.*` i18n copy, including the canonical backend rejection
  sentence: "A workspace must always have at least one active Owner."
- Added backend integration coverage for the new read fields and dashboard
  pure-helper coverage for filtering, row modeling, activity grouping,
  route discrimination, error mapping, event-access role options, and event
  role-change retry planning.

## Manual Preview Checklist

Preview run used the seeded local workspace at `http://localhost:3300` with
`admin@runsheet.events`, `manager@runsheet.events`, and `Password123!`.

- Remove member confirmation: passed. The Viewer row opened a destructive
  confirmation dialog; Escape closed it without firing the mutation.
- Last-Owner remove disabled: passed. The only active Owner rendered disabled
  remove and role controls with the canonical sentence visible.
- Self-target remove disabled: passed. The caller's own row disabled Remove
  and showed self-target helper copy.
- Self-target role select disabled: passed. The caller's own workspace-role
  select was disabled.
- Owner-target protection: passed. As a non-Owner Admin, the Owner target
  rendered disabled role/remove controls, hid the Owner option from editable
  role choices, and showed Owner-target helper copy.
- No raw invite link in production UI: passed. The invite dialog and pending
  invitation drawer rendered no raw invitation token or invite URL pattern.
- Event role-change partial-failure recovery: passed. With GraphQL requests
  intercepted so `revokeEventMembership` succeeded and `grantEventMembership`
  failed, the row showed the partial-failure alert; Retry re-issued only
  `grantEventMembership` and kept the alert visible after a second failure.
- Event role-change revoke failure: passed. With `revokeEventMembership`
  intercepted to fail, no `grantEventMembership` request was issued and no
  retry alert was shown.
- Event grant duplicate handling: passed. A member with one role on an event
  could still select that event in Grant access, while the already-held role
  was excluded from the role select.
- Filters: passed. `/` focused member search; search filtered to Viewer;
  role/status/event-access filters rendered in desktop and mobile controls.
- Pending invitation event access prediction: passed. The seeded Admin
  invitation rendered as "All events" and matched the All events filter model.
- Invite action permission gating: passed. A Viewer without
  `workspace.members.invite` did not see the Invite member button.
- Drawer routing and back navigation: passed. Opening Details and Activity
  kept the list mounted and preserved search params; browser Back returned
  from Activity to Details.
- Activity tab pagination: partially verified. Activity search, event/type
  filters, empty state, and route rendering passed against seed data; no seeded
  member had enough activity rows to render and click Load more.
- Responsive/mobile behavior: passed. At 390px width, the desktop table header
  was hidden, mobile rows showed member, role, status, and event-access
  context, and the bottom filter sheet opened.
- Accessibility basics: passed for labelled search/filter controls, dialog and
  sheet close behavior, keyboard Escape handling, and real link-based drawer
  tabs.

## Deviations / Notes

- Pending invitations do not expose a full Activity tab. The task directory
  explicitly defers pending-invitation activity until a dedicated authorized
  backend contract exists, so no `WorkspaceInvitation.activity` field or route
  was introduced.
- `workspace-member.ts` uses the authorized workspace members list and selects
  the requested opaque member id client-side. This avoids adding a new root
  query while preserving backend authorization on every fetched field.
- `workspace-member-activity.ts` also uses the authorized workspace members
  list because the task forbids adding a new root member query. That means the
  activity field is selected for each active member in the list before the
  client keeps the requested opaque id.
- The event role-change flow uses the required revoke-then-grant sequence; no
  `updateEventMembership` mutation was added.

## Wrap-up — 2026-05-16

Follow-up tightening pass on top of the 2026-05-15 commits:

- Fixed the dashboard typecheck regression on
  `apps/dashboard/src/modules/workspaces/members/components/members-list-page.tsx`
  by narrowing the row link's `aria-current` to the `"page"` literal.
- Mapped the backend's Owner-target rejection wording
  (`"Only Owner can manage Owner memberships"`) to a dedicated
  `members.errors.ownerTargetProtected` toast key. Mirrors the existing
  last-owner canonical-sentence detection in `member-error-map.ts`. Added the
  corresponding English i18n key.
- Extracted the duplicated Owner-role hiding helper into
  `apps/dashboard/src/modules/workspaces/members/lib/role-visibility.ts`
  (`isCallerOwner`, `getAssignableWorkspaceRoles`). Replaced the inlined
  `callerIsOwner` + `roles.filter` blocks in three components: the member
  detail drawer, the invite dialog, and the invitation detail drawer. Pure
  Vitest tests co-located.
- Extracted the duplicated event-access bucket classifier
  (`allEvents` / `specific-events` / `no-event-access`) into
  `classifyEventAccess` next to `toMemberListRows`. Both the active-member and
  pending-invitation row branches now call the helper. Pure Vitest tests
  cover the boundary cases.
- Added an urql graphcache `updates` block to `apps/dashboard/src/lib/urql-client.ts`
  invalidating `Query.workspaceMembers` after `removeWorkspaceMember` and
  `Query.workspaceInvitations` after `inviteWorkspaceMember` /
  `revokeWorkspaceInvitation`. The existing manual `refetchAll()` calls remain
  as a safety net for now.
- Quality gates after the change: `pnpm codegen`,
  `pnpm --filter @runsheet/api typecheck`, `pnpm --filter @runsheet/api test`
  (142 tests), `pnpm --filter @runsheet/dashboard typecheck`,
  `pnpm --filter @runsheet/dashboard test` (104 tests, +10 from the new
  helpers), and `pnpm --filter @runsheet/dashboard lint` all pass.
  Backend integration tests were not re-run locally because
  `TEST_DATABASE_URL` is not set in this environment; the existing CI
  integration suite covers `member-read-fields.integration.test.ts`.
- No behavior changes that would re-invalidate the manual preview checklist
  above. The new error-map branch fires only on a backend rejection the UI
  already disables for the corresponding controls (defense in depth).
