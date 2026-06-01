# 05. Auth Identity Linking Helpers

## Objective

Implement the callback outcome helpers for existing Google sign-in, new
Google sign-up, and signed-in account linking without creating a broad
service/facade layer.

## Dependencies

- Task 04.
- Task 01 for repository helpers is recommended before final integration.

## Files Likely Touched

- `apps/api/src/modules/auth/oauth/flows.ts` (new)
- `apps/api/src/modules/auth/oauth/dispatch.ts` (new)
- `apps/api/src/modules/auth/oauth/redirects.ts`
- `apps/api/src/modules/auth/helpers/sessions.ts` (only if a narrow
  call-signature adjustment is needed)
- `apps/api/src/modules/auth/helpers/cookies.ts`
- `apps/api/src/db/repositories/auth-identities.repo.ts`
- `apps/api/src/db/repositories/users.repo.ts`
- `packages/validation/src/index.ts`
- `apps/api/src/core/errors/http-status.ts`
- `apps/api/src/modules/email/**` or `packages/email/**` for security
  templates/outbox integration
- `apps/api/src/modules/auth/oauth/flows.integration.test.ts`

## Steps

1. Define a typed Google claims input from task 03's verifier:
   - `sub`,
   - normalized email,
   - raw display names if present,
   - `emailVerified`,
   - `picture`.
2. Implement `intent=sign_in`:
   - existing `(google, sub)` identity issues a standard session,
   - no identity and unverified Google email rejects,
   - no identity and existing `users.email` redirects to generic
     "sign in first, then connect Google" guidance,
   - no identity and no user creates user + Google identity + session in
     one transaction.
3. Implement `intent=link`:
   - require callback session user id equals consumed state user id,
   - require verified Google email,
   - require normalized Google email equals normalized current user email,
   - reject `sub` linked to another user,
   - reject different Google identity already linked to current user,
   - treat same identity as idempotent success,
   - insert new Google identity in a transaction.
4. Add shared error codes needed by these flows:
   - `GOOGLE_IDENTITY_ALREADY_LINKED`,
   - `GOOGLE_EMAIL_MISMATCH`,
   - `GOOGLE_EMAIL_UNVERIFIED`.
5. Enqueue `system.google_identity_linked.v1` after successful new identity
   creation in sign-up and link flows.
6. Return a typed outcome to the callback route:
   - redirect path,
   - user id,
   - whether avatar import should run,
   - coarse log event name.
7. Keep shared helpers local to `modules/auth/oauth/`; do not introduce an
   `auth.service.ts` or `use-cases/` folder.

## Tests

- `pnpm --filter @runsheet/api test:integration -- flows.integration.test.ts`

Required cases:

- Existing Google identity signs in and sets standard cookies.
- New Google sign-up creates user + identity.
- New Google sign-up rejects unverified email.
- Existing password account with matching email is not silently merged.
- Signed-in link succeeds for verified matching email.
- Signed-in link rejects unverified email.
- Signed-in link rejects different Google email.
- Signed-in link rejects `sub` linked to another user.
- Signed-in link rejects current user already linked to a different Google
  `sub`.
- Link email is enqueued once for new link/sign-up and not for idempotent
  same-identity callback.
- New shared error codes map to stable HTTP statuses.

## Acceptance Criteria

- Email is never used as provider account id.
- Unauthenticated callbacks never merge into existing password accounts.
- Link flow is explicit, signed-in, and verified-email-bound.
- Session issuance uses the existing `issueSession()` helper.
- Security email enqueue participates in the same transaction as the
  identity write when practical, or failures cannot leave a half-applied
  identity/email state.

## Non-Goals

- Invitation acceptance; task 10 owns that intent.
- Disconnect mutation; task 06 owns it.
- Avatar import implementation; task 07 owns it.
