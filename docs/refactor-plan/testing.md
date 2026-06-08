# Testing Refactor Plan

## Current Structure

- API unit and integration tests live beside source owners under
  `apps/api/src/**` with shared helpers under `apps/api/test`.
- Package tests live beside package code.
- Dashboard tests are pure helper tests only; no React Testing Library, jsdom,
  JSX render tests, or `*.test.tsx`.
- Storybook is the dashboard visual testing surface.
- CI runs unit, integration, production-smoke, storybook coverage checks, and
  source-boundary checks.

## Findings

- `docs/dev/operating-manual.md:356` documents the test policy.
- `apps/dashboard/scripts/check-test-policy.mjs:6` blocks `.test.tsx`,
  Testing Library, jsdom, render helpers, and static JSX rendering.
- `scripts/check-storybook-coverage.mjs:179` fails only strict UI missing
  stories; dashboard scopes are advisory.
- Large API integration tests exist in workspaces, billing, items, and
  invitations. They are behavior-heavy and appropriate for persisted workflows.
- Worker Pub/Sub route and relay have unit tests.

## Refactor Opportunities

### Promote Selected Dashboard Story Coverage

- **Severity:** Medium
- **Effort:** Medium
- **Impact:** UI quality
- **Type:** Visual coverage
- **Files:** `scripts/storybook-coverage.config.mjs`,
  `apps/dashboard/src/components/*`, `apps/dashboard/src/modules/*/components/*`
- **Problem:** Dashboard visual coverage is advisory, with known missing shared
  and module component stories.
- **Recommendation:** Promote a small scope only after stories exist. Do not
  make all dashboard modules strict at once.
- **Steps:** Add stories for stable shared controls; update config; keep partner
  ignores documented.
- **Risks:** Provider-heavy shell components can make strict coverage brittle.
- **Verify:** `pnpm check:storybook-coverage`.

### Add CSRF Enforce-Mode Tests

- **Severity:** High
- **Effort:** Medium
- **Impact:** Security
- **Type:** Integration coverage
- **Files:** `apps/api/src/app/security/csrf.ts`,
  auth route tests, GraphQL route tests
- **Problem:** CSRF exists but is report-only; enforce behavior needs tests
  before rollout.
- **Recommendation:** Add focused tests for unsafe GraphQL and REST requests with
  missing/mismatched tokens and exempt routes.
- **Steps:** Test `buildCsrfPreHandler("enforce")`; add app-level coverage for
  `/graphql` and exempt routes.
- **Risks:** Tests tied too closely to implementation details can slow rollout.
- **Verify:** `pnpm --filter @runsheet/api test`.

### Keep Large Integration Tests Focused

- **Severity:** Low
- **Effort:** Ongoing
- **Impact:** Maintainability
- **Type:** Test hygiene
- **Files:** `apps/api/src/**/*.integration.test.ts`,
  `apps/api/test/helpers/*`
- **Problem:** Some integration files are large, but they cover complex
  workflows.
- **Recommendation:** Extract setup/request helpers only when repeated in the
  same file or across files. Keep assertions near behavior.
- **Steps:** Move boilerplate to local bottom helpers; promote only common
  helpers to `apps/api/test/helpers`.
- **Risks:** Over-shared helpers can hide behavior under test.
- **Verify:** API integration tests.

### Replace Test `any` Only When It Spreads

- **Severity:** Low
- **Effort:** Small
- **Impact:** Type hygiene
- **Type:** Test cleanup
- **Files:** `apps/worker/src/handlers/*.test.ts`,
  dashboard Storybook mock factories
- **Problem:** Safety scans found `any`/casts mostly in tests and stories.
- **Recommendation:** Leave isolated test casts if they are intentional; clean
  them when touching those tests or when they obscure behavior.
- **Steps:** Add narrow fake dependency types when a test file changes.
- **Risks:** Type-perfect test doubles can be more complex than the behavior.
- **Verify:** Relevant workspace tests.

## Dead Code / Unused Exports

Knip reports unused test helper exports in `apps/api/test/helpers/items.ts`.
Clean these before making Knip blocking.

## Dependency Review

Testing dependencies are workspace-local and aligned: Vitest, Storybook,
Playwright for Storybook/browser tooling, and MSW for dashboard stories. No
removal recommended.

## Security Notes

Testing should never require real secrets. Existing CI uses fixture values for
production-smoke.

## Performance Notes

Integration tests run with `INTEGRATION_TEST_WORKERS=4` in CI. Keep new DB tests
selective.

## Test Coverage Gaps

- CSRF enforce-mode behavior.
- Dashboard Storybook coverage for selected shared/advisory components.
- Worker production config validation for missing Pub/Sub push token.

## Recommended Order

1. Add CSRF enforce-mode tests before enforcement.
2. Add worker push-token config test.
3. Expand dashboard stories selectively.
4. Keep large integration tests behavior-focused.

