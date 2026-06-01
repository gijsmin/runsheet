# 04. Backend tests

## Goal

Cover bootstrap, cookie lifecycle, report-only logging, exact
exemptions, origin defense-in-depth, and Stripe raw-body preservation.

## Dependencies

- Tasks 02, 03.

## Scope

### Bootstrap and cookie lifecycle

- `GET /auth/csrf` sets `rs_csrf`.
- Login sets or rotates `rs_csrf`.
- Refresh rotates `rs_csrf`.
- Logout clears `rs_csrf`.
- Cookie attributes match the spec.

### Middleware and exemptions

- `POST /graphql` with a matching header succeeds.
- Missing/mismatched header produces report-only warnings while
  `CSRF_MODE = "report-only"`.
- `/auth/refresh` bypasses the token match but rejects a bad `Origin`.
- `/auth/logout` bypasses the token match but still obeys origin
  checks.
- `/webhooks/stripe` bypasses the token match and still receives the
  raw body for signature verification.
- Arbitrary unsafe POST routes are not exempt by default.

### Matcher coverage

- Exact path tests for the three exempt routes.
- `EXEMPT_PREFIX_PATHS` is empty and does not broaden coverage.
- OAuth GET routes are not treated as unsafe-method exemptions.

## Non-scope

- Dashboard tests (task 06).

## Implementation Notes

- Use stub handlers where needed so the test proves CSRF behavior
  rather than 404 behavior.

## Likely Files / Modules

- `apps/api/src/modules/auth/__tests__/csrf-cookie-lifecycle.integration.test.ts`
- `apps/api/src/app/security/__tests__/csrf-middleware.integration.test.ts`
- `apps/api/src/app/security/__tests__/csrf-exempt-paths.test.ts`

## Acceptance Criteria

- All listed cases pass.

## Test Expectations

- This task is the backend test task.

## Permission / Security Notes

- Tests must prove the narrow exemption surface and origin
  defense-in-depth.

## Activity Logging Notes

- Assert structured warning/failure logs where relevant.

## Handoff Notes

- Task 07 reuses these scenarios in manual QA.
