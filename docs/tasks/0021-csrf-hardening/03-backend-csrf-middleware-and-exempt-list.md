# 03. Backend CSRF middleware + exact exemptions

## Goal

Add CSRF middleware for unsafe methods with a report-only mode,
preserving narrow exact exemptions and origin checks.

## Dependencies

- Task 02.

## Scope

### Middleware

Add middleware for unsafe methods (`POST`, `PUT`, `PATCH`, `DELETE`)
that compares `X-CSRF-Token` to `rs_csrf` on non-exempt routes.

### Constants

- `CSRF_MODE` is a code-level constant.
- In this task it remains `"report-only"`.
- `EXEMPT_PATHS` initially contains exactly:
  - `/auth/refresh`
  - `/auth/logout`
  - `/webhooks/stripe`
- `EXEMPT_PREFIX_PATHS` exists but starts empty.

### Defense-in-depth

- `/auth/refresh` remains origin-checked and still requires the signed
  refresh cookie even though it is CSRF-exempt.
- `/auth/logout` remains origin-checked even though it is CSRF-exempt.
- OAuth GET routes are not added to exemptions.
- Do not add a `/auth/oauth/` prefix exemption.
- Preserve Stripe raw-body handling for `/webhooks/stripe`.

## Non-scope

- Dashboard header attachment (task 05).
- Any enforcement-mode flip beyond the `"report-only"` constant.

## Implementation Notes

- Report-only mode should log the same failure metadata that enforce
  mode would use, without blocking the request.
- Keep the matcher conservative and easy to audit.

## Likely Files / Modules

- `apps/api/src/app/build-app.ts`
- `apps/api/src/app/security/csrf.ts`
- `apps/api/src/app/security/csrf-exempt-paths.ts`

## Acceptance Criteria

- Exact exemption constants match the spec.
- `EXEMPT_PREFIX_PATHS` exists and is empty.
- Report-only mode is a code constant, not an env var.
- `/auth/refresh` and `/auth/logout` remain origin-checked.
- Stripe raw-body verification remains compatible.

## Test Expectations

- Backend tests in task 04 cover report-only behavior and origin
  defense-in-depth.

## Permission / Security Notes

- Avoid any broad exemption that would silently expand attack surface.

## Activity Logging Notes

- Structured logs only for CSRF warnings/failures.

## Handoff Notes

- Task 05 depends on the route/middleware contract defined here.
