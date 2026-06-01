# 03. Auth/session repository work

## Goal

Add the repository methods needed by password reset and password change without
duplicating 0012 semantics.

## Dependencies

- Task 01.
- Task 02.
- 0012 for session-management behavior, if already landed.

## Scope

- Extend `apps/api/src/db/repositories/auth-identities.repo.ts` with a
  transaction-safe method to update a password identity hash by user/password
  provider.
- Add or consume `repos.authSessions.revokeAllForUserExceptSession({
  userId,
  sessionId,
  now,
})`.
- Ensure repository methods can be used through transaction-scoped `repos`.
- Ensure `revokeAllForUser` and `revokeAllForUserExceptSession` are documented
  in terms of non-revoked active rows.

## Non-scope

- GraphQL resolver implementation.
- Active sessions UI; owned by 0012.
- Workspace permission changes.

## Implementation Notes

- `changePassword` must scope session revocation to `ctx.user.id`.
- `resetPassword` uses `revokeAllForUser`.
- `changePassword` uses `revokeAllForUserExceptSession` only when
  `signOutOtherSessions !== false`.
- Do not clear current-session cookies for password change because the current
  session survives.

## Acceptance Criteria

- Password hash update is available through transaction-scoped repos.
- `revokeAllForUserExceptSession` revokes every non-current active session and
  keeps the current session.
- Methods are compatible with 0012 task expectations.

## Test Expectations

- Repository tests cover multiple sessions, revoked sessions, expired sessions
  if the existing repo distinguishes them, and current-session preservation.
