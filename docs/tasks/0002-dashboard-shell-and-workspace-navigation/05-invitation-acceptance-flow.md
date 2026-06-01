# 05. Invitation acceptance flow

## Status

mostly implemented / maintain current behavior

## Goal

Keep `/invite/:token` aligned with the current public preview and authenticated
acceptance flow.

## Current code baseline

Implemented already:

- `apps/dashboard/src/routes/_auth/invite.$token.tsx`
- `apps/dashboard/src/modules/invite/api/use-invitation-by-token.ts`
- `apps/dashboard/src/modules/invite/api/use-accept-invitation.ts`
- `apps/dashboard/src/modules/invite/components/invitation-acceptance.tsx`
- `apps/dashboard/src/modules/invite/components/invitation-details-card.tsx`
- `apps/dashboard/src/graphql/queries/invitation-by-token.ts`
- `apps/dashboard/src/graphql/mutations/accept-workspace-invitation.ts`
- `apps/dashboard/src/graphql/fragments/invitation-preview.ts`
- invite token helper tests under `apps/dashboard/src/modules/invite/lib/`

The API public preview type is `WorkspaceInvitationPreview`. It intentionally
uses narrow `InvitationWorkspace` and `InvitationUser` types. Those types do
not expose logo or avatar fields until 0004.

## Token safety rules

The raw invitation token may appear only in:

- the `/invite/:token` URL path
- a safe same-origin `next=/invite/:token` path while bouncing through auth
- GraphQL variables for `InvitationByToken` and `AcceptWorkspaceInvitation`

It must not be written to local storage, session storage, breadcrumbs, error
messages, analytics, logs, persisted cache keys, or user-visible copy.

## Maintenance rules

- Keep `InvitationByToken` and `AcceptWorkspaceInvitation` in
  `SENSITIVE_OPERATION_NAMES`.
- Keep `invitationByToken` usable before auth.
- Keep `acceptWorkspaceInvitation` authenticated.
- Keep email mismatch as a separate state from unavailable/expired/revoked.
- On successful accept:
  - refetch bootstrap state
  - write the accepted workspace slug as last workspace
  - navigate to `/:workspaceSlug/events`
- Do not add invitation logo/avatar/file behavior in 0002.

## Acceptance criteria

- Valid token preview renders workspace, inviter, role, sent-to email, and
  correct action state.
- Unauthenticated users are sent through login/register with a safe next path.
- Authenticated matching-email users can accept the invitation.
- Email mismatch does not accept and explains which account is needed.
- Unavailable, expired, revoked, and already accepted states do not leak token
  details.
- Successful acceptance lands on the workspace events route.

## Test requirements

- Keep existing invite helper tests.
- Add tests only when token/next handling changes.
- Run:
  - `pnpm codegen` after operation changes
  - `pnpm --filter @runsheet/dashboard typecheck`
  - `pnpm --filter @runsheet/dashboard test`

## Out of scope

- Invitation management UI.
- Logo/avatar/file rendering. See spec 0004.
- Email delivery.
