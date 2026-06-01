# 02. Backend bootstrap endpoint + cookie lifecycle

## Goal

Add `GET /auth/csrf` and manage the `rs_csrf` cookie lifecycle for
bootstrap, login, refresh, and logout.

## Dependencies

- Task 01.

## Scope

### Bootstrap endpoint

Add `GET /auth/csrf` as a public REST route that ensures the browser
has a CSRF cookie before anonymous dashboard `POST /graphql`.

### Cookie lifecycle

`rs_csrf`:

- `SameSite=Lax`
- `Secure` in production
- `Path=/`
- not `HttpOnly` so the dashboard can read and echo it

Behavior:

- `GET /auth/csrf` sets the cookie for anonymous bootstrap.
- Successful `login` sets or rotates the cookie.
- Successful `POST /auth/refresh` rotates the cookie.
- `POST /auth/logout` clears the cookie.

The token is not persisted server-side.

## Non-scope

- Middleware enforcement/report-only behavior (task 03).
- Dashboard bootstrap waiting logic (task 05).

## Implementation Notes

- Document in code comments that the non-HttpOnly attribute is
  intentional and security-reviewed.
- Reuse the existing auth cookie helpers where possible so clearing and
  setting behavior stays consistent.

## Likely Files / Modules

- `apps/api/src/modules/auth/helpers/csrf-token.ts`
- `apps/api/src/modules/auth/helpers/cookies.ts`
- `apps/api/src/modules/auth/helpers/sessions.ts`
- `apps/api/src/modules/auth/routes/csrf.ts`
- `apps/api/src/modules/auth/routes/refresh.ts`
- `apps/api/src/modules/auth/routes/logout.ts`
- `apps/api/src/modules/auth/mutations/login.ts`
- `apps/api/src/modules/auth/mutations/register.ts`

## Acceptance Criteria

- `GET /auth/csrf` exists and sets `rs_csrf`.
- Login and refresh establish/rotate `rs_csrf`.
- Logout clears `rs_csrf`.
- Cookie attributes match the spec.

## Test Expectations

- Backend tests in task 04 cover bootstrap plus cookie lifecycle.

## Permission / Security Notes

- The new route is safe `GET`; do not add it to unsafe-method
  exemptions.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 03 adds middleware and exact exemptions around this lifecycle.
