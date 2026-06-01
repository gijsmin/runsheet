# 06. GraphQL User Google Identity And Disconnect

## Objective

Expose the caller's linked Google identity safely and implement
`disconnectGoogleIdentity` with last-identity and sole-owner recovery
protection.

## Dependencies

- Task 01.
- Task 05.

## Files Likely Touched

- `apps/api/schema/auth.schema.graphql`
- `apps/api/src/modules/auth/resolvers.ts`
- `apps/api/src/modules/auth/fields.ts` or a focused auth field resolver
  file if introduced by local pattern.
- `apps/api/src/modules/auth/mutations/disconnect-google-identity.ts` (new)
- `apps/api/src/modules/auth/mapper.ts` or `oauth/mapper.ts` (new, if
  mapping needs a focused owner)
- `apps/api/src/db/repositories/workspace-memberships.repo.ts`
- `apps/api/src/db/repositories/roles.repo.ts`
- `packages/validation/src/index.ts`
- `apps/api/src/core/errors/http-status.ts`
- `apps/dashboard/src/graphql/fragments/user.ts`
- `apps/dashboard/src/graphql/mutations/disconnect-google-identity.ts`
- `apps/dashboard/src/modules/account/api/use-disconnect-google-identity.ts`

## Steps

1. Add GraphQL SDL:
   - `GoogleIdentity`,
   - `User.googleIdentity`,
   - `disconnectGoogleIdentity`.
2. Run `pnpm codegen`.
3. Implement `User.googleIdentity`:
   - resolve only the current user's Google identity in viewer contexts,
   - return `id`, normalized `email`, and `linkedAt`,
   - never return `providerAccountId`.
4. Implement `disconnectGoogleIdentity`:
   - require auth,
   - load the caller's Google identity,
   - no-op and return current user when none exists,
   - load all identities for the caller,
   - reject with `LAST_IDENTITY_PROTECTION` when Google is the only
     identity,
   - load password identity,
   - if no password identity, check sole-owner state,
   - reject with `LAST_OWNER_NO_PASSWORD` when the user is sole active
     Owner in any workspace.
5. Add shared error codes:
   - `LAST_IDENTITY_PROTECTION`,
   - `LAST_OWNER_NO_PASSWORD`.
6. Implement sole-owner helper with repository methods:
   - resolve seeded Owner role ids by `(scope='workspace', key='owner',
     is_system=true)`,
   - list active owner memberships for the user,
   - count active owners in those workspaces,
   - return the workspace names/slugs needed for user-facing copy only if
     safe to expose to the caller.
7. Delete the Google identity inside a transaction and enqueue
   `system.google_identity_unlinked.v1`.
8. Add dashboard GraphQL document and hook. UI rendering is task 09.

## Tests

- `pnpm codegen`
- `pnpm --filter @runsheet/api test:integration -- disconnect-google-identity`
- `pnpm --filter @runsheet/dashboard check:gql`

Required backend cases:

- `User.googleIdentity` returns null when unlinked.
- `User.googleIdentity` returns linked email/date without provider account id.
- Disconnect no-ops when no Google identity exists.
- Disconnect rejects when Google is the only identity.
- Disconnect rejects when caller has no password identity and is sole Owner
  of at least one workspace.
- Disconnect succeeds when caller has a password identity.
- Disconnect succeeds when caller has no password identity but is not sole
  Owner anywhere.
- Unlink email is enqueued.
- No `activity_log` row is written.
- New shared error codes map to stable HTTP statuses.

## Acceptance Criteria

- GraphQL exposes only the safe Google identity shape.
- Disconnect cannot lock the user out of their account.
- Disconnect cannot leave a sole-owner workspace without a password recovery
  path.
- Generated GraphQL artifacts are updated.

## Non-Goals

- Account dialog UI.
- OAuth start/callback routes.
- Password creation or recovery UX; this task only points users to existing
  password/recovery paths.
