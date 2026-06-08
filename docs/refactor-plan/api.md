# API Refactor Plan

## Current Structure

- `apps/api/src/app/build-app.ts` composes Fastify plugins, origin checks,
  cookies, rate limiting, CSRF pre-handler, HTTP routes, and GraphQL.
- `apps/api/src/core/graphql/context.ts` builds per-request GraphQL context,
  loads auth from cookies, and constructs request-scoped DataLoaders.
- Domain behavior lives under `apps/api/src/modules/*` with inline resolver and
  route handlers.
- Storage and file upload paths live under `apps/api/src/core/storage` and
  `apps/api/src/modules/files`.
- Billing webhook handling is a sanctioned REST exception under
  `apps/api/src/modules/billing/routes/webhook.ts` and
  `apps/api/src/modules/billing/webhook/*`.

## Findings

- `apps/api/src/app/build-app.ts:46` registers Helmet with CSP disabled, which is
  acceptable for an API service but should remain API-only.
- `apps/api/src/app/build-app.ts:57` blocks unsafe methods from unknown origins,
  with explicit unsubscribe and Stripe webhook exceptions.
- `apps/api/src/app/security/csrf.ts:6` hard-codes `CSRF_MODE` to
  `"report-only"`; `buildApp` installs it at line 81.
- `apps/api/src/core/graphql/context.ts:66` and line 74 perform session and user
  repository reads for every authenticated GraphQL request.
- `apps/api/src/modules/billing/routes/webhook.ts` reads a raw Stripe body and
  validates signature before processing.
- File upload completion validates uploaded object size and MIME magic bytes in
  `apps/api/src/modules/files/mutations/complete-file-upload.ts`.

## Refactor Opportunities

### Configurable CSRF Enforcement

- **Severity:** High
- **Effort:** Medium
- **Impact:** Security
- **Type:** Security hardening
- **Files:** `apps/api/src/app/security/csrf.ts`,
  `apps/api/src/app/config/*`, `apps/dashboard/src/lib/csrf.ts`,
  `apps/dashboard/src/lib/urql-client.ts`
- **Problem:** CSRF validation is implemented but report-only by code constant.
- **Recommendation:** Move mode into validated API config, keep the current
  default during rollout, then enforce after dashboard bootstrap and telemetry
  are proven.
- **Steps:** Add config field; test report-only and enforce behavior; run
  dashboard against enforce mode locally; update docs/spec 0021 status.
- **Risks:** Premature enforcement can block legitimate dashboard POSTs if the
  bootstrap cookie is missing or stale.
- **Verify:** `pnpm --filter @runsheet/api test`, targeted auth/CSRF
  integration tests, and `pnpm typecheck`.

### Measure Auth Context Hot Path

- **Severity:** Medium
- **Effort:** Medium
- **Impact:** Performance
- **Type:** Performance refactor
- **Files:** `apps/api/src/core/graphql/context.ts`,
  `packages/database/src/repositories/auth-sessions.repo.ts`,
  `packages/database/src/repositories/users.repo.ts`
- **Problem:** Every authenticated GraphQL request does a session lookup and a
  user lookup before resolver execution.
- **Recommendation:** Measure this first, then consider a narrow combined repo
  read or request-local auth cache. Do not replace DB-backed session truth with
  raw JWT-only auth.
- **Steps:** Add timing around auth load without logging tokens; inspect query
  volume under dashboard boot; add a repository helper only if data supports it.
- **Risks:** Caching auth too broadly can weaken revocation behavior.
- **Verify:** Auth tests, GraphQL integration smoke, and log sampling with no
  sensitive fields.

### Keep Billing Webhook Dispatch Easy To Audit

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Maintainability
- **Type:** Local cleanup
- **Files:** `apps/api/src/modules/billing/webhook/dispatch.ts`,
  `apps/api/src/modules/billing/webhook/stripe-objects.ts`
- **Problem:** Stripe webhook behavior depends on a supported-event switch and
  object normalization helpers.
- **Recommendation:** Keep the inline switch, but ensure supported-event lists
  and object normalization tests cover every event branch as events change.
- **Steps:** Compare current handlers to tests; add missing branch tests only
  where a handler exists; avoid a generic event-handler framework.
- **Risks:** Over-abstracting webhook dispatch would hide Stripe-specific
  behavior.
- **Verify:** Existing billing webhook tests and `pnpm --filter @runsheet/api test`.

### Trim API Dead Exports

- **Severity:** Low
- **Effort:** Small
- **Impact:** Maintainability
- **Type:** Dead-code cleanup
- **Files:** `apps/api/src/modules/attendees/helpers/custom-field-audit.ts`,
  `apps/api/src/modules/auth/oauth/oauth-flow-result.ts`,
  `apps/api/test/helpers/items.ts`
- **Problem:** Knip reports unused API exports and test-helper exports.
- **Recommendation:** Unexport or remove only symbols with no current importers.
- **Steps:** Convert public exports to local constants/types where possible;
  rerun `pnpm knip`.
- **Risks:** Test helpers can be intentionally exported for near-term fixtures;
  remove only if no referenced task needs them.
- **Verify:** `pnpm knip` and relevant API tests.

## Dead Code / Unused Exports

- `CUSTOM_FIELD_AUDIT_ACTIVITY_TYPE` at
  `apps/api/src/modules/attendees/helpers/custom-field-audit.ts:12`.
- `OAuthSessionResult` at
  `apps/api/src/modules/auth/oauth/oauth-flow-result.ts:1`.
- `CREATE_GUESTLIST` and `ItemScenarioUser` in
  `apps/api/test/helpers/items.ts`.

## Dependency Review

API dependencies include runtime packages also owned by shared packages
(`@google-cloud/pubsub`, OpenTelemetry/Sentry packages, `pino`, `react-email`,
`zod`). `knip.json` ignores several of them for `apps/api`. Because Docker
bundles workspace packages but externalizes third-party imports, dependency
placement must be tested against `apps/api/Dockerfile` before moving anything.

## Security Notes

Origin checks, cookie signing, CSRF plumbing, Stripe raw-body verification, and
file MIME validation are present. The main security gap is rollout state:
`CSRF_MODE` is report-only.

## Performance Notes

The most concrete performance candidate is auth context loading before resolver
execution. DataLoaders already exist per request; add more only for observed
N+1 resolver behavior.

## Test Coverage Gaps

- Enforce-mode CSRF GraphQL and REST tests.
- Auth-load timing/behavior tests if a combined lookup is introduced.
- Billing webhook branch tests when supported Stripe events change.

## Recommended Order

1. Remove unused API exports.
2. Add CSRF mode config and tests without changing production default.
3. Run enforce mode in local/non-prod.
4. Measure auth context cost before changing query shape.

