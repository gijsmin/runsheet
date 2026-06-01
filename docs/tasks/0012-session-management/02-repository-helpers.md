# 02. Repository helpers for session listing and bulk-revocation

## Goal

Add `listActiveByUser({ userId, now })` and
`revokeAllForUserExceptSession({ userId, sessionId, now })` to
`apps/api/src/db/repositories/auth-sessions.repo.ts`, plus pure
helpers for parsing the user-agent string.

## Dependencies

- Task 01 (SDL).

## Scope

- Extend the repo with the two methods documented in
  [0012 §Repository additions](../../specs/0012-session-management.md).
- Add `apps/api/src/modules/auth/helpers/parse-user-agent.ts`:
  - `parseUserAgent(ua: string | null): string` returns a stable
    device label (e.g. "Chrome on macOS"). Falls back to "Unknown
    device".
- Co-located unit tests for the user-agent helper.

## Non-scope

- Resolver implementation — task 03.

## Implementation Notes

- Style per [docs/dev/api-architecture.md](../../dev/api-architecture.md).
- The user-agent parser should not depend on a heavy library; a small
  regex covering Chrome/Firefox/Safari/Edge on macOS/Windows/iOS/Android
  is enough.
- `revokeAllForUserExceptSession` returns the count of affected rows.

## Likely Files / Modules

- `apps/api/src/db/repositories/auth-sessions.repo.ts`
- `apps/api/src/modules/auth/helpers/parse-user-agent.ts` (new)
- `apps/api/src/modules/auth/helpers/parse-user-agent.test.ts` (new)

## Acceptance Criteria

- The repo methods compile and follow the existing style.
- Helpers produce the documented outputs for common inputs and
  fall back gracefully.
- Unit tests pass.

## Test Expectations

- Pure unit tests; no DB.

## Permission / Security Notes

- Session IP addresses may be returned in full. The helpers leave IP values
  unchanged.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 03 wires the resolvers to these helpers.
