# 05. Dashboard pending-invitation drawer — stale-grant classification and badges

## Goal

Keep the existing inline-edit pending-invitation drawer behavior. Add
stale-grant classification so each row renders the correct badge
("Will receive on accept" for valid grants, "Will not apply" for stale
ones). Render stale rows as disabled/muted with an accessible tooltip
explaining why.

The drawer remains the **canonical edit surface** for pending event
grants. Each inline change continues to call
`inviteWorkspaceMember`, which uses the existing revoke-and-resend
behavior. No separate Resend dialog is introduced.

## Context

- The drawer at
  [apps/dashboard/src/modules/workspaces/invitations/components/invitation-detail-drawer.tsx](../../../apps/dashboard/src/modules/workspaces/invitations/components/invitation-detail-drawer.tsx)
  already implements the inline-edit Event access editor
  (`PendingInvitationEventAccess`).
- Task 04 extracts the inline editor into a shared component at
  `apps/dashboard/src/modules/workspaces/invitations/components/invitation-event-access-editor.tsx`,
  used in both drawer and invite-dialog modes. This task layers the
  stale-grant treatment onto the drawer mode.
- The backend resolver returns the underlying records (including
  soft-deleted and archived) for stale grants per
  [0008 §`WorkspaceInvitation.eventGrants` resolver](../../specs/0008-workspace-invitation-event-grants.md).
  GraphQL types stay non-null. The dashboard classifies staleness from
  `event.deletedAt`, `event.status`, and `role.deletedAt`.

## Dependencies

- Task 02 (backend canonical shape including archived-event handling).
- Task 04 (shared inline editor extraction).
- 0006's pending-invitation drawer scaffolding.

## Scope

- Extend the existing `WorkspaceInvitation` GraphQL document (the
  fragment used by the invitation drawer) to select the fields needed
  for staleness classification if not already selected:
  - `eventGrants { event { id, name, status, deletedAt, dates { startsAt, endsAt } }, role { id, name, deletedAt }, grantedBy { id, name }, createdAt }`
  - `eventAccessSummary { allEvents, specificEventCount }`
- Add a pure stale-classifier helper at
  `apps/dashboard/src/modules/workspaces/invitations/lib/classify-invitation-event-grant.ts`:
  - Input: a resolved `WorkspaceInvitationEventGrant`
    (`{ event, role, grantedBy, createdAt }` shape).
  - Output: a discriminated union:
    `{ kind: 'valid' }`
    | `{ kind: 'stale-event-deleted' }`
    | `{ kind: 'stale-event-archived' }`
    | `{ kind: 'stale-role-deleted' }`
  - Pure function; no React, no routing, no async.
- Use the classifier in the shared editor (drawer mode) to:
  - Render valid rows with the existing event/role pickers and a
    "Will receive on accept" affordance.
  - Render stale rows as disabled/muted with a "Will not apply" badge
    and an `aria-describedby` tooltip. Pickers are disabled; the
    remove (X) button stays enabled so the user can clear the stale
    row.
- Render `EventAccessAllEventsBox` when
  `eventAccessSummary.allEvents === true` (already in place; verify
  it still works after task 04's extraction).
- No new add/remove logic; the existing inline-edit submission stays.

## Non-scope

- Inline-edit consistency hardening (replacement payload semantics,
  failed-mutation behavior) — owned by task 06.
- A separate Resend dialog or cache-pre-fill flow — out of scope per
  spec.
- Backend changes — already shipped (task 02 covers archived events).
- JSX rendering tests, RTL, jsdom, MSW.

## Implementation Notes

- The drawer is a TanStack Router child route. Use the existing layout
  pattern.
- The active-member drawer's "All events" card is the canonical visual
  reference for the read-only branch.
- Add the new i18n sub-keys under `members.eventAccess.invitation.*`
  and `members.eventAccess.errors.*` per
  [0008 §UI Notes — i18n](../../specs/0008-workspace-invitation-event-grants.md).
- Tooltip copy should distinguish among the three stale kinds
  (deleted event, archived event, deleted role) so the inviter
  understands what changed.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/invitations/components/invitation-detail-drawer.tsx`
- `apps/dashboard/src/modules/workspaces/invitations/components/invitation-event-access-editor.tsx`
  (extended with staleness rendering; the editor is the shared file
  from task 04)
- `apps/dashboard/src/modules/workspaces/invitations/lib/classify-invitation-event-grant.ts`
  (new pure helper)
- `apps/dashboard/src/modules/workspaces/invitations/lib/classify-invitation-event-grant.test.ts`
  (new, co-located pure test)
- `apps/dashboard/src/graphql/queries/...` (extend the invitation
  fragment if needed to include `deletedAt` / `status` selections)
- `packages/i18n/src/locales/en/members.ts` (i18n keys)

## Acceptance Criteria

- The drawer continues to allow inline add, remove, and role-change on
  pending grants via the shared editor in drawer mode.
- Valid grants render with a "Will receive on accept" affordance.
- Stale grants render disabled/muted with a "Will not apply" badge
  and an accessible tooltip describing why (event deleted, event
  archived, or role deleted).
- The classifier helper correctly identifies each stale kind.
- `EventAccessAllEventsBox` still renders when
  `eventAccessSummary.allEvents === true`.
- Pure-helper tests pass.
- `pnpm --filter @runsheet/dashboard typecheck` and
  `pnpm --filter @runsheet/dashboard test` pass.

## Test Expectations

- Co-located Vitest unit tests for the classifier helper covering:
  - Valid grant (event active, role active) → `'valid'`.
  - Deleted event (`event.deletedAt !== null`) →
    `'stale-event-deleted'`.
  - Archived event (`event.status === 'archived'`) →
    `'stale-event-archived'`.
  - Deleted role (`role.deletedAt !== null`) → `'stale-role-deleted'`.
  - Precedence when multiple conditions are true (e.g. deleted event
    + deleted role): the classifier returns a deterministic priority
    order — pick one and document it (suggested:
    event-deleted > event-archived > role-deleted).
- No JSX rendering tests, no RTL, no jsdom.

## Permission / Security Notes

- N/A beyond the existing 0006 drawer permission gating.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 06 hardens inline-edit consistency (full replacement payload,
  preserve grants on failed mutation).
- Task 08 covers the dashboard test gate.
