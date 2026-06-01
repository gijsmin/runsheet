# 08. Backend tests

## Goal

Integration tests for request / confirm / cancel + token edges +
race conditions.

## Dependencies

- Tasks 04, 05, 06, 07.

## Scope

Under `apps/api/src/modules/auth/__tests__/`:

### `requestEmailChange`

- Happy path: row inserted, two emails enqueued.
- Subsequent request supersedes prior row.
- Same-as-current email: `INVALID_INPUT`.
- Taken email (other user has it): `EMAIL_TAKEN`.
- Rate-limit: 4th call in a day → `TOO_MANY_REQUESTS`.

### `cancelEmailChange` (mutation)

- Active request: cancelled; informational email enqueued.
- No active request: no-op.

### Cancel via REST link

- Valid token: cancels.
- Invalid token: generic page; no state change.
- Expired / consumed / cancelled / superseded request: generic
  page.

### `confirmEmailChange`

- Happy path:
  - `users.email` updated to new email.
  - `auth_identities.email` and `provider_account_id` updated.
  - `users.email_verified_at` flipped to `now()`.
  - All sessions revoked.
  - Auth cookies cleared on response.
  - Structured log emitted with session-revoked count.
- Race: another user claims the email between request and
  confirm → `EMAIL_TAKEN`.
- Invalid token: `INVALID_TOKEN`.
- Expired token: `INVALID_TOKEN`.
- Consumed token: `INVALID_TOKEN`.
- Cancelled token: `INVALID_TOKEN`.
- Concurrent confirms on the same token: only one wins.

### Post-change verification

- Previous email's password-reset flow no longer resolves to the
  user (their `auth_identities.provider_account_id` has changed).
- Login with new email succeeds.

### Activity log assertions

- No `activity_log` rows written by any of the above.

## Non-scope

- Frontend tests (task 09).

## Implementation Notes

- Use existing test fixtures for user setup.
- Mock outbox at the `enqueueEmail` level.
- The session-revocation assertion verifies `auth_sessions`
  records have `revoked_at` set.

## Likely Files / Modules

- `apps/api/src/modules/auth/__tests__/email-change-*.integration.test.ts`

## Acceptance Criteria

- All listed test cases pass.

## Test Expectations

- This task IS the backend test task.

## Permission / Security Notes

- Tests verify the atomic update is truly atomic (no partial
  state).

## Activity Logging Notes

- Tests assert no `activity_log` rows.

## Handoff Notes

- Task 09 covers dashboard tests + manual QA.
