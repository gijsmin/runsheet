# Security Refactor Plan

## Current Structure

- API origin, cookie, CSRF, CORS, Helmet, rate-limit, and body-limit controls
  live in `apps/api/src/app`.
- Auth routes/mutations live in `apps/api/src/modules/auth`.
- Dashboard uses HttpOnly cookie auth and only reads the CSRF cookie.
- Worker Pub/Sub push auth lives in `apps/worker/src/pubsub/register-pubsub-routes.ts`.
- Observability redaction lives in `packages/observability`.
- Infra public/private ingress is documented under `infra/docs/networking.md`.

## Findings

- `apps/api/src/app/build-app.ts:47` uses explicit CORS origins with
  credentials.
- `apps/api/src/app/build-app.ts:57` checks origin for unsafe methods.
- `apps/api/src/app/security/csrf.ts:6` sets report-only CSRF mode.
- `apps/dashboard/src/lib/urql-client.ts:3` documents that the client never
  reads tokens.
- `apps/worker/src/pubsub/register-pubsub-routes.ts:26` permits unauthenticated
  push route registration when token is missing.
- `packages/observability/src/redaction.ts:1` redacts a broad set of sensitive
  fields.
- `infra/docs/networking.md:22` documents Cloud Run direct URL bypass risk.

## Refactor Opportunities

### Enforce CSRF

- **Severity:** High
- **Effort:** Medium
- **Impact:** Browser mutation security
- **Type:** Security hardening
- **Files:** `apps/api/src/app/security/csrf.ts`,
  `apps/dashboard/src/lib/csrf.ts`, `apps/dashboard/src/lib/urql-client.ts`
- **Problem:** CSRF failures are logged but not blocked.
- **Recommendation:** Make mode config-driven and roll out enforce mode.
- **Steps:** See `api.md` and `auth.md`.
- **Risks:** Token bootstrap regressions can block GraphQL.
- **Verify:** CSRF tests and dashboard smoke.

### Require Worker Push Secret

- **Severity:** High
- **Effort:** Small
- **Impact:** Internal endpoint security
- **Type:** Security hardening
- **Files:** `apps/worker/src/config/pubsub-push.ts`,
  `apps/worker/src/pubsub/register-pubsub-routes.ts`
- **Problem:** Missing token means no verifier.
- **Recommendation:** Reject production config when push is enabled without a
  token.
- **Steps:** See `worker.md`.
- **Risks:** Requires infra secret wiring.
- **Verify:** Worker config tests and deploy smoke.

### Add Cloud Run API Origin Protection

- **Severity:** High
- **Effort:** Medium
- **Impact:** Edge bypass protection
- **Type:** Infra/app security
- **Files:** `infra/docs/networking.md`,
  `infra/live/prd/cloud-run-api/terragrunt.hcl`, API request hooks
- **Problem:** Cloudflare proxying alone does not prevent direct `run.app`
  traffic.
- **Recommendation:** Implement documented origin header or stronger ingress
  design.
- **Steps:** See `infra.md`.
- **Risks:** Misconfiguration can block all API traffic.
- **Verify:** Direct origin denied; Cloudflare path allowed.

### Verify Downloaded Deploy Binaries

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Supply-chain security
- **Type:** CI hardening
- **Files:** `.github/workflows/deploy.yml`
- **Problem:** Cloud SQL Auth Proxy is downloaded and executed without checksum.
- **Recommendation:** Add checksum verification or official pinned setup action.
- **Steps:** See `ci-cd.md`.
- **Risks:** Upgrade process needs checksum maintenance.
- **Verify:** Deploy migration job.

## Dead Code / Unused Exports

Removing unused `.codex/hooks` and unused validation/auth exports reduces
surface area, but no direct vulnerability was identified from Knip output.

## Dependency Review

Consider nonzero `minimumReleaseAge` and keep `allowBuilds` explicit. Do not add
security libraries without concrete need.

## Security Notes

Strong controls already present: HttpOnly token cookies, no frontend token
storage, origin allow-list, Stripe signature verification, file MIME/size checks,
redaction, and source-boundary checks. The priority is rollout/completeness.

## Performance Notes

Security checks should stay cheap. CSRF comparison is constant-time for equal
length buffers; origin/header checks are low overhead.

## Test Coverage Gaps

- CSRF enforce mode.
- Worker push token missing in production.
- Origin header behavior once implemented.

## Recommended Order

1. Worker push token required in production.
2. CSRF config and enforce-mode tests.
3. Cloud Run origin protection.
4. Deploy binary integrity verification.

