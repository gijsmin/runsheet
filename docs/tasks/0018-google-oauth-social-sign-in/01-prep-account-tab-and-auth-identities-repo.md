# 01. Prep Account Tab And Auth Identities Repo

## Objective

Make the small preparatory changes needed by later OAuth UI and backend
tasks: account tab navigation must support replacing only the Google
placeholder, and the auth identity repository must expose focused Google
identity reads/deletes without exposing sensitive provider account ids.

## Dependencies

- Task 00.

## Files Likely Touched

- `apps/api/src/db/repositories/auth-identities.repo.ts`
- `apps/api/src/db/repositories/auth-identities.repo.integration.test.ts`
- `apps/dashboard/src/modules/account/components/account-tab-nav.tsx`
- `apps/dashboard/src/modules/account/components/account-tab-panel.tsx`
- `apps/dashboard/src/modules/account/lib/account-dialog-search.ts`
- `apps/dashboard/src/modules/account/lib/account-dialog-search.test.ts`

## Steps

1. Add repository methods to `auth-identities.repo.ts`:
   - `findByUserId(userId)` returning all identities for a user.
   - `findByUserAndProvider({ userId, provider })`.
   - `deleteByUserAndProvider({ userId, provider })` returning the deleted
     row or `null`.
   - `findProviderAccountWithUser({ provider, providerAccountId })` if task
     05 needs the joined user row for OAuth sign-in.
2. Keep repository methods data-access only:
   - no password hashing,
   - no email normalization,
   - no permission or disconnect-protection decisions.
3. Add or update repository integration tests for:
   - listing multiple identities for a user,
   - returning null for missing provider,
   - deleting only the caller's provider row,
   - preserving uniqueness behavior on `(provider, providerAccountId)` and
     `(userId, provider)`.
4. Refactor account tab navigation so placeholder state is data-driven:
   - Google can become an implemented tab without making Notifications look
     implemented.
   - Notifications remains clearly "Coming soon".
5. Keep route/search behavior unchanged:
   - valid tabs still include `profile`, `password`, `sessions`, `google`,
     `notifications`.
   - invalid `?account=` still resolves to Profile.

## Tests

- `pnpm --filter @runsheet/api test:integration -- auth-identities.repo.integration.test.ts`
- `pnpm --filter @runsheet/dashboard test -- account-dialog-search.test.ts`

If the repo test file does not exist yet, create it beside the repository
or extend the existing repository test pattern used in `apps/api/src/db/repositories/`.

## Acceptance Criteria

- Later tasks can ask the repository for a user's identities, a user's
  Google identity, and delete the user's Google identity.
- No GraphQL surface exposes `providerAccountId`.
- Google tab can be implemented without removing the Notifications
  placeholder.
- No OAuth routes or GraphQL OAuth fields are added in this task.

## Non-Goals

- Adding `User.googleIdentity`.
- Implementing connect/disconnect UI.
- Implementing OAuth state, routes, or callback flow.
