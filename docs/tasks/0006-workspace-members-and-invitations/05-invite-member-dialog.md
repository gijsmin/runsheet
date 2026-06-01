# 05. Invite member dialog and invitation actions

## Goal

Wire the "Invite member" dialog opened from the members list page header,
plus the row actions to resend (revoke-and-resend) and revoke pending
invitations. Production UI never exposes raw invitation tokens.

## Context

[0006-workspace-members-and-invitations.md §Invite member dialog](../../specs/0006-workspace-members-and-invitations.md)
and [§Decisions Applied](../../specs/0006-workspace-members-and-invitations.md#decisions-applied)
define the invite flow:

- Invite: `inviteWorkspaceMember(workspaceId, input)` with `email` and
  `roleId`.
- Resend: there is no `resendInvitation` mutation. Re-invoking
  `inviteWorkspaceMember` for an email that already has an active
  invitation revokes the previous invitation (reason
  `superseded_by_resend`) and issues a fresh one. The dashboard surfaces a
  success toast describing the behavior.
- Revoke: `revokeWorkspaceInvitation(invitationId)` — direct revoke from a
  pending row's actions.

Raw invitation tokens are never exposed in production
([0001-core-foundation.md §Token/Code Handling for Invitations](../../specs/0001-core-foundation.md)).
The dev-only `inviteLink` payload field gated by
`EXPOSE_INVITATION_LINK_IN_PAYLOAD` is never surfaced in production UI.

## Dependencies

- 04 members-list-page (dialog trigger and pending row actions live there).
- 03 dashboard-graphql-documents-and-hooks
  (`useInviteWorkspaceMember`, `useRevokeWorkspaceInvitation`, and the
  minimal workspace role-options hook).
- 0001 core foundation: the mutations themselves.

## Scope

- Invite member dialog (modal `Dialog`, not a drawer):
  - Triggered by the page header "Invite member" button (Task 04 wires the
    trigger; this task implements the dialog).
  - Fields:
    - Email input — required, valid email format, client-side normalization
      to lowercase before submit (`@runsheet/validation` provides the
      schema; do not duplicate it).
    - Workspace role select — workspace-scope roles only. Owner role entry
      hidden unless the caller holds the Owner system workspace role.
  - Submit fires `inviteWorkspaceMember`. On success, toast a localized
    message (`members.invite.success`).
  - Successful resend (caller invited an email that already had an active
    invitation): the spec calls out the toast wording
    "Sent a new invitation to {email}" (`members.invite.successResend`).
  - Errors mapped to localized copy in `members.errors.*`:
    - `email_invalid` → field-level error
    - `email_already_member` → field-level error
    - `email_has_pending_invitation` → not an error: the mutation succeeds
      via revoke-and-resend; surface the resend success toast
    - `role_invalid_scope`, `role_deleted` → form-level error
    - `permission_denied` → destructive toast
    - unknown → generic destructive toast
- Pending invitation row actions on the members list and inside the drawer's
  invitation-summary card (Task 06):
  - **Resend invitation**: fires `inviteWorkspaceMember` for the
    invitation's email + role. No confirm dialog. Success toast describes
    the revoke-and-resend behavior. The previous pending row is replaced
    by the new pending row in the list (Task 04's merge re-renders).
  - **Revoke invitation**: opens a destructive confirm dialog with title
    "Revoke invitation to {email}?", body "They will no longer be able to
    join with the existing link.", confirm button "Revoke invitation".
    Confirm fires `revokeWorkspaceInvitation`.

## Non-scope

- The members list page chrome — Task 04.
- The member detail drawer Details tab — Task 06.
- The accept-invitation route at `/_auth/invite/:token` — owned by 0002.
- Any "Copy invite link" UI. Per spec, it must not exist in production.
- Adding a `resendInvitation` server mutation. The spec is explicit: resend
  is revoke-and-resend via the existing `inviteWorkspaceMember` call.

## Implementation Notes

- The Owner workspace-role entry is hidden when the caller is not Owner.
  Compute Owner caller status from the active workspace's `permissions` or
  membership role on the client; the backend re-checks server-side regardless.
- The role select uses the minimal workspace role-options hook introduced by
  Task 03. Do not wait for or depend on the 0007 full roles management hooks.
- The Email field uses the shared zod schema from `@runsheet/validation`
  (case-normalization happens server-side per
  [0001-core-foundation.md §Validation Rules](../../specs/0001-core-foundation.md);
  the dashboard sends the normalized lowercase form for UX consistency).
- The dialog uses the `@runsheet/ui` `Dialog` primitive with focus trap and
  Escape-to-close.
- The dialog must not display any raw token or link, and must not call the
  dev-only `inviteLink` field if it is selected anywhere. Confirm by
  inspecting the gql.tada selection set in Task 03.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/invitations/components/invite-member-dialog.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/invitations/components/revoke-invitation-confirm-dialog.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/members/components/invitation-row.tsx`
  (wire row actions)

## Acceptance Criteria

- A user with `workspace.members.invite` can invite a member by email and
  selected workspace role; the new pending invitation row appears in the
  list.
- Re-inviting the same email replaces the prior pending invitation via
  revoke-and-resend; a success toast describes the behavior.
- A user with `workspace.members.invite` can revoke a pending invitation
  via the destructive confirm dialog; the row leaves the list.
- The Owner workspace-role entry is hidden in the role select when the
  caller is not Owner.
- The dialog never exposes raw invitation tokens or invite links in
  production.
- Error codes are mapped to the documented `members.errors.*` keys.

## Test Expectations

Per [operating-manual.md §13](../../dev/operating-manual.md) and
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), dashboard
tests are Vitest `*.test.ts` only: pure-logic helpers, hooks, decision
helpers, and error mapping co-located beside the helper. Do not add
`*.test.tsx`, React Testing Library, jsdom, route integration tests, or
MSW. Destructive-safety, security-gating, and partial-failure recovery
verification happens in the preview workflow.

- **Vitest unit (logic only — covered by Task 12)**:
  - Invite error mapper: `email_invalid` → field-error key;
    `email_already_member` → field-error key;
    `email_has_pending_invitation` → resend success toast key (not an
    error); `role_invalid_scope` / `role_deleted` → form-error keys;
    `permission_denied` → destructive toast key; unknown → generic
    destructive toast key.
- **Manual preview check (security gating — covered by Task 12)**:
  the invite success toast and the pending-invitation drawer never
  render any DOM string that matches a raw invitation token / link
  pattern. Defense in depth against the dev-only `inviteLink` field
  ever leaking.
- **Manual verification (preview workflow)**:
  - Inviting a duplicate email triggers a revoke-and-resend; the new
    pending row appears in place of the previous one.
  - Revoking a pending invitation removes it from the list.
  - Owner role hidden for non-Owner callers (Owner-role visibility
    helper is straightforward enough that the rendered hide / show
    behavior is verified manually).
  - Resend success toast describes the revoke-and-resend behavior.
- Backend tests are in Task 11 (covers the resend write order
  `workspace.invitation_revoked` reason `superseded_by_resend` →
  `workspace.member_invited`) / 0001 for the mutations themselves.

## Permission / Security Notes

- Backend authorization is mandatory: both mutations enforce
  `workspace.members.invite` and the Owner-target rule for an Owner
  invitation regardless of UI state.
- Frontend permission gating (hiding the button, hiding the Owner option)
  is convenience only.
- Workspace isolation is enforced server-side. The slug is a routing
  convenience.
- Permission checks fail closed.
- Invitation security:
  - Raw invitation tokens must not appear in any production GraphQL
    response. The `inviteLink` dev-only field gated by
    `EXPOSE_INVITATION_LINK_IN_PAYLOAD` is not surfaced.
  - "Resend invitation" calls `inviteWorkspaceMember`; the previous
    invitation is revoked with reason `superseded_by_resend` and a fresh
    14-day expiry is issued.
  - Accepting an invitation requires the same email it was bound to
    (case-normalized lowercase) — backend-owned, not part of this task.
- Toasts and errors never include the raw invitation id beyond what the
  surface already exposes.

## Activity Logging Notes

- `inviteWorkspaceMember` writes `workspace.member_invited` with
  `{ email, role_id, expires_at }` metadata. The `email` field is the only
  PII permitted in this metadata payload — no display name, IP address,
  user agent, or other personal data.
- `revokeWorkspaceInvitation` writes `workspace.invitation_revoked` with
  `{ reason: 'manual' }` when called directly, or with `{ reason:
  'superseded_by_resend' }` when invoked by the resend path.
- The dashboard does not write activity directly.
- Activity metadata never includes raw tokens or `token_hash`.

## Handoff Notes

- Task 06's drawer surfaces the same resend/revoke actions on the
  invitation-summary card; reuse the same components.
- Task 12 covers the assertion set above.
- Task 10 finalizes the locale catalog for these dialogs.
