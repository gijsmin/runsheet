# 06. Dashboard tests

## Goal

Test bootstrap sequencing, cookie reading, header attachment, and
report-only-safe behavior.

## Dependencies

- Task 05.

## Scope

### Bootstrap tests

- Fresh load waits for `GET /auth/csrf` before anonymous
  `POST /graphql`.
- Authenticated flows do not regress once bootstrap completes.

### Cookie/header tests

- `readCsrfCookie()` returns the `rs_csrf` value when present.
- Unsafe requests attach `X-CSRF-Token`.
- Query-only requests are not gated by the CSRF header layer.

### Retry/report-only tests

- Report-only responses do not dead-end the user flow.
- Existing refresh-on-`UNAUTHENTICATED` behavior remains intact.

## Non-scope

- Backend tests (task 04).

## Implementation Notes

- Keep tests logic-only per dashboard testing rules.

## Likely Files / Modules

- `apps/dashboard/src/lib/csrf/read-csrf-cookie.test.ts`
- `apps/dashboard/src/lib/csrf/csrf-exchange.test.ts`
- `apps/dashboard/src/lib/urql-client.test.ts`

## Acceptance Criteria

- All listed cases pass.

## Test Expectations

- This task is the dashboard test task.

## Permission / Security Notes

- Tests must not accidentally normalize reading auth cookies in JS.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 07 turns the same scenarios into manual QA.
