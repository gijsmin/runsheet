# 06. Drawer inline-edit consistency and revoke-and-resend semantics

## Goal

Harden the pending-invitation drawer's inline-edit submission so each
change reliably replaces the prior grant set via revoke-and-resend
through `inviteWorkspaceMember`, without accidentally dropping current
grants on a failed mutation. This task replaces the earlier "Resend
pre-fill" task; resend pre-fill is out of scope per the spec decision
to keep the drawer as the canonical edit surface.

## Context

- The drawer inline-edit submission lives in
  [invitation-detail-drawer.tsx](../../../apps/dashboard/src/modules/workspaces/invitations/components/invitation-detail-drawer.tsx)
  under the `replaceInvitation` helper. It composes the full grants
  payload (existing + change) and calls `useInviteWorkspaceMember`
  through the `onReplace` callback on the inline editor.
- Task 04 extracts the inline editor into a shared component
  (`invitation-event-access-editor.tsx`) used in both drawer and
  dialog modes. This task focuses on the drawer-mode submission
  semantics.
- The existing flow already calls `inviteWorkspaceMember`, which
  revokes the prior invitation row (`reason = 'superseded_by_resend'`)
  and creates a new invitation in a single backend operation. The
  client side must:
  - Always send a **full replacement** grants payload (never a delta).
  - Keep the previous grants visible on screen if the mutation fails,
    so the user can retry without re-entering data.
  - Refresh the drawer to the new invitation's grants on success.
  - Avoid race conditions when multiple changes happen quickly
    (button-mash on a slow network).

## Dependencies

- Task 04 (shared editor extracted).
- Task 05 (stale-grant classification + badges).

## Scope

### Replacement payload semantics

- Move the payload-building logic out of the inline `replaceInvitation`
  closure into a pure helper
  `apps/dashboard/src/modules/workspaces/invitations/lib/build-grant-replacement-payload.ts`:
  - Input:
    `{ currentInvitation, change: { kind: 'add' | 'remove' | 'updateRole'; ... } }`.
  - Output: `eventGrants: { eventId: string; roleId: string }[]`
    representing the **full new set**.
  - Pure function; no React, no toast, no network.
- The drawer's `replaceInvitation` becomes a thin wrapper that:
  1. Calls the builder to produce the full payload.
  2. Calls `inviteWorkspaceMember({ email, roleId, eventGrants })`.
  3. On success: refetches and calls `onInvitationReplaced` with the
     new invitation.
  4. On failure: surfaces the mapped error via the shared error map
     (task 04 extension) and **does not mutate the displayed grants**.
- The builder excludes stale grants only when the change explicitly
  removes them. Stale-but-still-present rows survive a role change on
  a different valid row (they stay listed with the "Will not apply"
  badge until the user removes them).

### Failure handling

- When `inviteWorkspaceMember` rejects, the drawer keeps the prior
  invitation in view (do not optimistically clear the editor).
- The user can retry or revert manually; the editor state stays in
  sync with the displayed invitation.
- A destructive toast surfaces the error key from the extended
  `invite-error-map`.

### Concurrency

- The inline-edit submission is debounced/guarded so multiple rapid
  changes do not interleave. The simplest correct rule: while a
  mutation is in flight, disable the editor controls (busy state).
  This already exists via the `busy` prop on the editor; verify it is
  set for the duration of the mutation.

### Tests

- Pure helper tests for the replacement-payload builder, covering:
  - Add a grant → output contains existing valid grants + the new
    grant; stale grants pass through unchanged.
  - Remove a grant → output contains all current grants except the
    removed one (matched by `(eventId, roleId)`).
  - Update a grant's role → output contains the same `eventId` with
    the new `roleId`; ordering matches input order; no duplicates.
  - Stale grants pass through when not the target of the change.
  - Removing a stale grant produces a payload that no longer contains
    it.

## Non-scope

- A separate Resend dialog or cache-pre-fill flow — out of scope per
  spec.
- Cross-tab synchronization.
- Backend changes — none required; the existing revoke-and-resend
  semantics are reused.
- JSX rendering tests, RTL, jsdom, MSW.

## Implementation Notes

- The current `replaceInvitation` closure inline-builds the payload
  using `invitation.eventGrants.map(...)`. The pure helper accepts the
  same shape but returns the full new array; the closure shrinks to a
  call + mutation orchestration.
- Keep the busy/disabled rules already in the drawer; confirm they
  apply to all interactive controls during the in-flight state.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/invitations/components/invitation-detail-drawer.tsx`
- `apps/dashboard/src/modules/workspaces/invitations/components/invitation-event-access-editor.tsx`
  (shared editor; verify busy-state coverage)
- `apps/dashboard/src/modules/workspaces/invitations/lib/build-grant-replacement-payload.ts`
  (new pure helper)
- `apps/dashboard/src/modules/workspaces/invitations/lib/build-grant-replacement-payload.test.ts`
  (new, co-located pure test)

## Acceptance Criteria

- The drawer's inline-edit submission goes through the pure helper.
- Each inline change sends a full replacement payload; stale grants
  pass through unchanged unless explicitly removed.
- On mutation failure, the displayed grants remain unchanged and a
  toast surfaces the mapped error.
- The editor is busy/disabled for the duration of the in-flight
  mutation.
- All pure-helper tests pass.
- `pnpm --filter @runsheet/dashboard typecheck` and
  `pnpm --filter @runsheet/dashboard test` pass.
- No new `*.test.tsx`, RTL, jsdom, or MSW dependencies.

## Test Expectations

- Co-located Vitest unit tests for `build-grant-replacement-payload`
  covering the cases enumerated above. `.test.ts` only; no JSX, no
  rendering.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A in this task; the backend logs `workspace.invitation_revoked`
  (reason `superseded_by_resend`) and `workspace.member_invited` per
  the existing flow.

## Handoff Notes

- Task 08 covers the dashboard test gate; the tests added here
  contribute to that gate.
