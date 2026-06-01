# 10. Backend tests for `updateMe`

## Goal

Cover the `updateMe` mutation with integration tests under
`apps/api/src/modules/users/`.

## Dependencies

- Task 01.

## Scope

Add the following cases:

- Authenticated caller can update `firstName` and `lastName`; the row
  persists.
- Authenticated caller can update `language` only; other fields
  unchanged. Returned `User.language` reflects the new value.
- Authenticated caller can update `timezone` only; other fields
  unchanged. Returned `User.timezone` reflects the new value.
- Combined update of all four fields in one call applies all four
  atomically.
- Whitespace-only values for `firstName` / `lastName` / `timezone`
  coerce to null.
- Empty string for `timezone` coerces to null.
- Length > 120 (after trim) is rejected with `INVALID_INPUT`
  (aligned with `registerInputSchema`).
- Length = 120 (after trim) is accepted.
- Invalid timezone (`"Not/A/Zone"`) is rejected with `INVALID_INPUT`.
- Valid IANA timezones (`"UTC"`, `"Europe/Amsterdam"`,
  `"America/New_York"`) are accepted.
- Unauthenticated callers receive `UNAUTHENTICATED`.
- Cross-user isolation: a client-supplied user id has no effect; the
  mutation always targets `ctx.user.id`.
- No activity rows are written.

## Non-scope

- Avatar mutation coverage — already in the 0004 task batch.
- Dashboard tests — owned by task 11.

## Implementation Notes

- Use `describeWithTestApp` and the existing GraphQL helper for
  `app.inject(...)` calls.

## Likely Files / Modules

- `apps/api/src/modules/users/mutations/update-me.integration.test.ts`
  (new)

## Acceptance Criteria

- Every documented case passes.
- `pnpm --filter @runsheet/api test:integration` includes the new
  file.

## Test Expectations

- DB-backed integration tests only.

## Permission / Security Notes

- The tests verify the caller-scoped target.

## Activity Logging Notes

- The tests verify no `activity_log` rows are written for `updateMe`.

## Handoff Notes

- Task 11 covers dashboard pure-helper tests.
