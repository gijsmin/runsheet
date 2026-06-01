# 10. Invitation Acceptance Google Flow

## Objective

Implement `intent=invitation_accept` end to end: backend callback outcome
and dashboard invitation button, while preserving invitation token
security and email-match rules.

## Dependencies

- Task 04.
- Task 05.
- Task 08.

## Files Likely Touched

- `apps/api/src/modules/auth/oauth/invitation-flow.ts` (new)
- `apps/api/src/modules/auth/oauth/dispatch.ts`
- `apps/api/src/modules/invitations/mutations/accept-workspace-invitation.ts`
  or a narrow shared helper extracted beside it.
- `apps/api/src/modules/workspaces/invitations/event-grants.ts`
- `apps/api/src/modules/workspaces/invitations/activity.ts`
- `apps/api/src/modules/auth/oauth/invitation-flow.integration.test.ts`
- `apps/dashboard/src/modules/invite/components/invitation-acceptance.tsx`
- `apps/dashboard/src/modules/auth/lib/google-oauth-url.ts`
- `apps/dashboard/src/modules/invite/lib/google-invite-url.test.ts` or
  extend `google-oauth-url.test.ts`
- `packages/i18n/src/locales/en/auth.ts`

## Steps

1. Backend:
   - load invitation by hash stored in `oauth_states.invitation_token_hash`,
   - reject missing, expired, revoked, or already accepted invitation,
   - require Google `email_verified = true`,
   - require normalized Google email equals invitation email.
2. Existing Google identity path:
   - load identity by `(google, sub)`,
   - require identity user email still normalizes to invitation email,
   - accept invitation for that user,
   - issue session and redirect to workspace.
3. New user path:
   - if no identity and no existing user email, create user + Google
     identity + membership + session in one transaction,
   - materialize event grants using existing invitation behavior,
   - write existing workspace member-joined activity,
   - enqueue Google identity linked security email.
4. Existing password account path:
   - if `users.email` exists but no Google identity exists, do not merge,
   - redirect to generic guidance to sign in with existing method and
     connect Google first.
5. Extract shared invitation acceptance logic only if needed:
   - keep it narrow and invitation-specific,
   - no broad service/facade layer,
   - preserve existing GraphQL `acceptWorkspaceInvitation` behavior.
6. Dashboard:
   - add "Continue with Google" to unauthenticated invitation preview,
   - build URL with `intent=invitation_accept` and raw invitation token,
   - keep sign-in/create-account paths unchanged,
   - show generic mismatch/failure copy.
7. Add i18n under `auth.invitations.google.*`.

## Tests

- `pnpm --filter @runsheet/api test:integration -- invitation-flow.integration.test.ts`
- `pnpm --filter @runsheet/dashboard test -- google-oauth-url.test.ts`
- `pnpm --filter @runsheet/dashboard typecheck`

Required backend cases:

- Matching existing Google identity accepts invitation.
- Matching new Google user creates user, identity, membership, and session.
- Email mismatch rejects.
- Unverified Google email rejects.
- Expired invitation rejects.
- Revoked invitation rejects.
- Already accepted invitation rejects.
- Existing password account without Google identity does not merge.
- Event grants materialize exactly as existing invitation accept does.
- Workspace deactivation behavior matches existing accept flow.

## Acceptance Criteria

- Invitation Google flow enforces normalized email match.
- No unauthenticated email-based account merge occurs.
- Existing invitation invariants and activities are preserved.
- Dashboard offers Google on invitation preview without removing existing
  sign-in/register paths.

## Non-Goals

- Changing invitation token format.
- Letting Google email override invitation email.
- Adding current-password challenge during callback.
