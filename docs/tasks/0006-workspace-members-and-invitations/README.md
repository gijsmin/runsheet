# Workspace Members and Invitations Tasks

## Spec

[docs/specs/0006-workspace-members-and-invitations.md](../../specs/0006-workspace-members-and-invitations.md) — Status: shipped.

> Audit (2026-05-21): every task is landed; status column below already
> reads `shipped`.

## Overview

Spec 0006 completes the `/:workspaceSlug/members` product surface using the
foundations shipped by 0001 (member, invitation, event-membership tables and
every member-management mutation), 0002 (dashboard shell, workspace boundary,
members placeholder route, invitation acceptance route), and 0004 (user avatars
via `User.avatar`).

The spec introduces **no new mutations** and **no new migrations**. The only
backend additions are read-only SDL fields on `WorkspaceMember`:
`eventAccessSummary`, `eventMemberships`, and `activity` (a paginated
`ActivityConnection`). All write paths reuse existing 0001 mutations:
`inviteWorkspaceMember` (also used for resend via revoke-and-resend),
`revokeWorkspaceInvitation`, `updateWorkspaceMemberRole`,
`removeWorkspaceMember`, `grantEventMembership`, and `revokeEventMembership`.

The dashboard merges `workspaceMembers` (status `ACTIVE`) and
`workspaceInvitations` (open) into a single list, supports a path-based
detail drawer at `/:workspaceSlug/members/:workspaceMembershipId` (with
nested `/activity` tab segment) and at
`/:workspaceSlug/members/invitations/:invitationId` for pending invitations,
and wires the per-event grant/revoke flow with the documented
partial-failure recovery. Pending invitation detail shows the invitation
summary and invite actions in MVP; it does not expose a full Activity tab
unless a future spec adds a dedicated authorized invitation-activity
contract.

## Task Order

| # | Task file | Purpose | Dependencies | Status |
|---|-----------|---------|--------------|--------|
| 01 | [01-backend-read-fields-sdl.md](01-backend-read-fields-sdl.md) | Add the three read-only SDL fields on `WorkspaceMember` (eventAccessSummary, eventMemberships, activity); SDL/codegen only | 0001 SDL surface | shipped |
| 02 | [02-repository-batch-helpers-and-dataloaders.md](02-repository-batch-helpers-and-dataloaders.md) | Repository batch helpers, per-request DataLoaders, and field resolvers that back the new fields | 01 | shipped |
| 03 | [03-dashboard-graphql-documents-and-hooks.md](03-dashboard-graphql-documents-and-hooks.md) | Handwritten gql.tada documents and hooks for members, invitations, role options, active-member activity, mutations | 01–02, 0001 mutations | shipped |
| 04 | [04-members-list-page.md](04-members-list-page.md) | Members list page: merged active + pending list, filters, sorting, permission-aware actions, mobile layout | 03 | shipped |
| 05 | [05-invite-member-dialog.md](05-invite-member-dialog.md) | Invite dialog, resend via revoke-and-resend, revoke pending invitation; no copy-invite-link in production | 04 | shipped |
| 06 | [06-member-detail-drawer-details-tab.md](06-member-detail-drawer-details-tab.md) | Drawer wired as child route at `/members/:workspaceMembershipId` (and `/members/invitations/:invitationId`), Details tab: workspace role card, Owner/last-owner/self states, pending invitation state | 04 | shipped |
| 07 | [07-event-access-editor.md](07-event-access-editor.md) | Event access grant, revoke, role change (revoke + grant) with partial-failure inline alert | 06 | shipped |
| 08 | [08-member-activity-tab.md](08-member-activity-tab.md) | Active-member activity feed: grouped Today/Yesterday/Earlier headers, filters, cursor pagination | 06 | shipped |
| 09 | [09-remove-member-flow.md](09-remove-member-flow.md) | Remove member confirm dialog with last-owner / Owner-target / self protection messaging | 06 | shipped |
| 10 | [10-i18n-accessibility-polish.md](10-i18n-accessibility-polish.md) | `members.*` i18n namespace, accessibility attributes, mobile and keyboard polish | 04–09 | shipped |
| 11 | [11-backend-tests.md](11-backend-tests.md) | Backend integration tests for the new read fields, DataLoaders, member activity inclusion rule | 01–02 | shipped |
| 12 | [12-dashboard-tests.md](12-dashboard-tests.md) | Dashboard component/integration tests across the surface | 04–10 | shipped |

See [implementation-handoff.md](implementation-handoff.md) for the completion
record (2026-05-15 with a 2026-05-16 tightening pass).

## Follow-up: invitation event grants

After 0006 shipped, the invitation surface was extended so an inviter can
attach event memberships to an invitation at invite time and have them
materialize atomically on accept (commit `d5bad02`). 0006 still describes
invitations as carrying only a workspace role; the extended behavior is
owned by
[docs/specs/0008-workspace-invitation-event-grants.md](../../specs/0008-workspace-invitation-event-grants.md).
Cross-reference that spec for the invite dialog's per-event grant rows,
the `InviteWorkspaceMemberInput.eventGrants` schema, the
`workspaceInvitations` `eventGrants` field, and the accept-time
materialization activity.

## Dependency Graph

```
01 backend-read-fields-sdl
   └── 02 repository-batch-helpers-and-dataloaders
         ├── 03 dashboard-graphql-documents-and-hooks
         │     └── 04 members-list-page
         │           ├── 05 invite-member-dialog
         │           └── 06 member-detail-drawer-details-tab
         │                 ├── 07 event-access-editor
         │                 ├── 08 member-activity-tab
         │                 └── 09 remove-member-flow
         └── 11 backend-tests
04–09 ──> 10 i18n-accessibility-polish
04–10 ──> 12 dashboard-tests
```

## Suggested Implementation Sequence

The spec recommends a strict ordering and so does this directory. Backend
work lands first as a single reviewable slice; then the dashboard wiring; then
the UI slices in vertical order.

1. **Phase A — Backend (single PR or two PRs):**
   - 01 backend-read-fields-sdl
   - 02 repository-batch-helpers-and-dataloaders
   - 11 backend-tests (alongside 01–02)
2. **Phase B — Dashboard wiring:**
   - 03 dashboard-graphql-documents-and-hooks (single PR)
3. **Phase C — UI slices, each independently reviewable:**
   - 04 members-list-page
   - 05 invite-member-dialog
   - 06 member-detail-drawer-details-tab
   - 07 event-access-editor
   - 08 member-activity-tab
   - 09 remove-member-flow
4. **Phase D — Polish:**
   - 10 i18n-accessibility-polish (after 04–09)
   - 12 dashboard-tests (alongside 04–10; do not defer to the very end)

Recommended PR cadence:
- One PR for 01–02 with 11's tests.
- One PR for 03.
- One PR per UI slice (04, 05, 06, 07, 08, 09).
- One PR for 10.
- One PR (or merged into the slice PRs) for 12.

## Cross-Spec Dependencies

- **Depends on 0001 core foundation**: every mutation, every protection
  (last-owner, Owner-target, self-removal), every validation rule, and
  `Query.workspaceMembers` / `Query.workspaceInvitations` are owned by 0001.
  This task batch reuses them.
- **Depends on 0002 dashboard shell and workspace navigation**: the
  authenticated `_app` route group, the `/:workspaceSlug` workspace boundary,
  the `/:workspaceSlug/members` placeholder, and the invitation acceptance
  route at `/_auth/invite/:token` are owned by 0002.
- **Depends on 0004 files and media**: user avatars resolve through
  `User.avatar`. If 0004 has not shipped, the members surface falls back to
  initials-only avatars per the spec.
- **Coordinates with 0007 workspace roles and permissions**: the role-detail
  Assigned users tab in 0007 navigates here using the path-based child
  routes `/:workspaceSlug/members/:workspaceMembershipId` for active members
  and `/:workspaceSlug/members/invitations/:invitationId` for pending
  invitations (no compound identifier, no colon prefix). The route shape
  must remain stable.
- **Role options hook ownership**: 0006 owns the minimal workspace
  role-options query/hook needed for member filters, invite role select, and
  role-change select. 0007 may later reuse or extend the same hook, but
  0006 must not depend on the full 0007 roles management hook.
- **Independent of 0005 workspace settings**: settings lives at
  `/:workspaceSlug/settings` (and child `roles`); the members surface lives
  at `/:workspaceSlug/members`.

## Completion Checklist

- [ ] All twelve task files written and reflect the approved spec text
  without inventing behavior.
- [ ] No database schema changes or migrations are added; read-only GraphQL
  SDL changes are expected.
- [ ] All existing 0001 mutations are wired without being reimplemented:
  `inviteWorkspaceMember`, `revokeWorkspaceInvitation`,
  `updateWorkspaceMemberRole`, `removeWorkspaceMember`,
  `grantEventMembership`, `revokeEventMembership`.
- [ ] Every member- and role-management surface enforces the spec's
  last-owner, Owner-target, and self-removal guardrails in both the UI and
  the backend, with copy noting the backend remains authoritative.
- [ ] No "Copy invite link" UI exists in production. The dev-only
  `EXPOSE_INVITATION_LINK_IN_PAYLOAD` field is never surfaced.
- [ ] Pending invitation detail does not expose a full Activity tab until a
  dedicated backend-authorized invitation activity contract exists.
- [ ] Activity metadata is consumed read-only; never tokens, hashes, raw
  URLs, storage keys, passwords, or secrets.
- [ ] i18n keys live under `members.*`.
- [ ] Backend tests cover the read-field shapes, DataLoader batching, and
  the member activity inclusion rule.
- [ ] Dashboard tests cover the full surface (filters, dialogs, drawer
  tabs, partial-failure recovery, mobile, accessibility).
- [ ] README dependency graph and sequence remain accurate as tasks are
  refined during implementation.
