# 07. Backend tests for session management

## Goal

Cover the three operations with integration tests per
[0012 §Test Plan](../../specs/0012-session-management.md).

## Dependencies

- Tasks 02, 03.

## Scope

Integration cases under `apps/api/src/modules/auth/`:

- `myActiveSessions` returns the caller's non-revoked, non-expired
  sessions ordered newest-first; `isCurrent` is set correctly.
- A caller cannot list another user's sessions; cross-user requests
  return only the caller's own data.
- `revokeSession` revokes one of the caller's sessions; cross-user
  attempts return `FORBIDDEN`; already-revoked sessions return
  `NOT_FOUND`.
- `revokeSession` on the current session emits cookie-clear headers.
- `revokeAllOtherSessions` revokes every non-current session and
  returns the count.
- IP display: full stored IP address is returned; null when the row had
  null IP.

## Non-scope

- Dashboard tests — task 08.

## Implementation Notes

- Use `describeWithTestApp`. Create fixture users + multiple sessions
  through `repos.authSessions.create(...)` directly to avoid spinning
  up real auth flows for every test.

## Likely Files / Modules

- `apps/api/src/modules/auth/sessions.integration.test.ts` (new)

## Acceptance Criteria

- Every documented case passes.

## Test Expectations

- DB- and app-backed integration tests.

## Permission / Security Notes

- Tests verify cross-user isolation and that refresh-hash never
  appears in responses.

## Activity Logging Notes

- Tests verify no `activity_log` rows are written by these
  operations.

## Handoff Notes

- Closes the backend slice.
