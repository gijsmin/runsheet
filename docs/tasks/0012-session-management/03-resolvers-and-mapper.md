# 03. Resolvers and mapper

## Goal

Implement the three resolvers and the `toAuthSessionInfo` mapper per
[0012 §Backend handler behavior](../../specs/0012-session-management.md).

## Dependencies

- Task 02.

## Scope

- Add `apps/api/src/modules/auth/queries/my-active-sessions.ts`:
  - `requireAuth(ctx)`.
  - `repos.authSessions.listActiveByUser({ userId, now })`.
  - Map each row through `toAuthSessionInfo(row, currentSessionId)`.
- Add `apps/api/src/modules/auth/mutations/revoke-session.ts`:
  - `requireAuth(ctx)`.
  - Look up the row; reject `NOT_FOUND` if missing/already-revoked;
    reject `FORBIDDEN` when `userId !== ctx.user.id`.
  - Inside a transaction, set `revoked_at = now()`.
  - If `sessionId === ctx.session.id`, set cookie-clear headers and
    return `signedOutCurrent: true`. Else return false.
- Add `apps/api/src/modules/auth/mutations/revoke-all-other-sessions.ts`:
  - `requireAuth(ctx)`.
  - Call `repos.authSessions.revokeAllForUserExceptSession(...)`.
  - Return `{ revokedCount }`.
- Add mapper at
  `apps/api/src/modules/auth/sessions/mapper.ts`:
  - `toAuthSessionInfo(row, currentSessionId)` returning the documented
    shape.
- Register the new resolvers in the auth slice.

## Non-scope

- Dashboard wiring — owned by task 05.

## Implementation Notes

- The mapper uses `parseUserAgent` from task 02 and passes through the stored
  session IP address unchanged.
- Use the existing cookie-clear helper from
  `apps/api/src/modules/auth/helpers/cookies.ts` for the current-session
  revoke path.

## Likely Files / Modules

- `apps/api/src/modules/auth/queries/my-active-sessions.ts` (new)
- `apps/api/src/modules/auth/mutations/revoke-session.ts` (new)
- `apps/api/src/modules/auth/mutations/revoke-all-other-sessions.ts`
  (new)
- `apps/api/src/modules/auth/sessions/mapper.ts` (new)
- `apps/api/src/modules/auth/resolvers.ts`

## Acceptance Criteria

- The three resolvers compile and pass typecheck.
- Cross-user access returns `FORBIDDEN`.
- Cookie-clear headers fire only when the current session is targeted.

## Test Expectations

- Integration coverage lives in task 07.

## Permission / Security Notes

- The mutations operate strictly on the caller's user id.

## Activity Logging Notes

- Structured logger only; no `activity_log` rows.

## Handoff Notes

- Task 04 adds the dashboard documents/hooks.
