# Auth Refactor Plan

## Current Structure

- Auth routes live under `apps/api/src/modules/auth/routes/*`.
- Auth mutations live under `apps/api/src/modules/auth/mutations/*`.
- Cookie helpers live in `apps/api/src/modules/auth/helpers/cookies.ts`.
- Access-token auth is loaded in `apps/api/src/core/graphql/context.ts`.
- Dashboard auth refresh is handled by `apps/dashboard/src/lib/urql-client.ts`.
- CSRF browser helpers live in `apps/dashboard/src/lib/csrf.ts`.

## Findings

- Access cookies are HttpOnly and JWT-signed; refresh cookies are signed,
  HttpOnly, and path-scoped to `/auth/refresh`.
- `apps/api/src/modules/auth/routes/refresh.ts` rotates refresh tokens and
  clears cookies on misses.
- `apps/api/src/app/security/csrf.ts:8` exempts `/auth/refresh`,
  `/auth/logout`, and `/webhooks/stripe` only.
- `apps/dashboard/src/lib/urql-client.ts:56` adds the CSRF header to urql
  operations and line 63 refreshes via `POST /auth/refresh`.
- `apps/dashboard/src/lib/csrf.ts:102` bootstraps CSRF cookies and line 112
  swallows transient bootstrap failures during report-only rollout.

## Refactor Opportunities

### Complete CSRF Rollout

- **Severity:** High
- **Effort:** Medium
- **Impact:** Security
- **Type:** Auth hardening
- **Files:** `apps/api/src/app/security/csrf.ts`,
  `apps/api/src/app/build-app.ts`, `apps/dashboard/src/lib/csrf.ts`,
  `apps/dashboard/src/lib/urql-client.ts`
- **Problem:** Browser mutation protection is implemented but not enforced.
- **Recommendation:** Make CSRF mode config-driven, prove dashboard bootstrap,
  then enforce.
- **Steps:** Add config; add tests for missing header/cookie in enforce mode;
  make dashboard bootstrap failures visible enough for rollout; update docs.
- **Risks:** Missing CSRF cookie on first anonymous GraphQL POST can block users.
- **Verify:** API auth/CSRF tests, dashboard smoke, `pnpm typecheck`.

### Decide Refresh Rotation Multi-Tab Behavior

- **Severity:** Medium
- **Effort:** Medium
- **Impact:** UX and security
- **Type:** Behavior-preserving planning before code
- **Files:** `apps/api/src/modules/auth/routes/refresh.ts`,
  `packages/database/src/repositories/auth-sessions.repo.ts`,
  `docs/dev/auth.md`
- **Problem:** Current refresh rotation treats stale refresh-token reuse as a
  miss and clears cookies. That is secure, but can be harsh for multi-tab races.
- **Recommendation:** Document whether the current strict behavior is intended.
  Only add a grace mechanism with explicit product/security approval.
- **Steps:** Record current behavior in docs; add a test that locks it in; open
  a separate spec if grace is desired.
- **Risks:** A grace window can weaken replay protection if underspecified.
- **Verify:** Refresh-route tests and auth integration tests.

### Keep Dashboard Token-Free

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Security
- **Type:** Guardrail hardening
- **Files:** `apps/dashboard/src/lib/urql-client.ts`,
  `apps/dashboard/src/lib/storage.ts`, `scripts/check-source-boundaries.mjs`
- **Problem:** The code is token-free today, but future offline/queue features
  could accidentally store credentials.
- **Recommendation:** Add source-boundary checks only if new storage surfaces
  appear. For now, keep `localStorage` limited to last workspace slug.
- **Steps:** No immediate code change; document storage policy in the relevant
  spec before adding offline queues.
- **Risks:** Over-broad static checks can flag legitimate browser APIs.
- **Verify:** `rg "localStorage|sessionStorage|document.cookie" apps/dashboard/src`.

## Dead Code / Unused Exports

- `OAuthSessionResult` is reported unused at
  `apps/api/src/modules/auth/oauth/oauth-flow-result.ts:1`.
- Auth forms have no dead exports reported except the web-only
  `EarlyAccessPayload`, covered in `web.md`.

## Dependency Review

Auth uses `jose`, `argon2`, and `arctic` in the API. No unused auth dependency
was reported by Knip. Do not move password or OAuth helpers into shared packages
unless a second server app needs them.

## Security Notes

The cookie model is strong: frontend code never reads access or refresh tokens.
The active security work is CSRF enforcement and clearly documented refresh
rotation behavior.

## Performance Notes

Auth context performs session and user lookup on each authenticated GraphQL
request. See `api.md` and `performance.md` before changing this.

## Test Coverage Gaps

- CSRF enforce-mode tests.
- Explicit refresh-token multi-tab/reuse behavior tests if not already present.
- Dashboard bootstrap failure behavior when API starts enforcing CSRF.

## Recommended Order

1. Lock in current refresh behavior with docs/tests.
2. Make CSRF mode configurable.
3. Enforce CSRF after dashboard bootstrap is proven.

