# Performance Refactor Plan

## Current Structure

- API GraphQL context constructs auth state and DataLoaders per request.
- Dashboard urql client uses cache-first policy with graphcache updates.
- Database repositories encode query filters and list pagination.
- UI data-table has virtualization helpers and tests.
- Cloud Run API/worker sizing lives in Terragrunt stacks.

## Findings

- `apps/api/src/core/graphql/context.ts:66` and line 74 perform auth session and
  user reads per authenticated GraphQL request.
- `apps/dashboard/src/lib/urql-client.ts:50` sets app-wide `cache-first`.
- `packages/ui/src/data-table/lib/virtualization.ts` and related helpers have
  unit tests.
- `packages/database/src/schema/*` contains targeted indexes for many list and
  outbox paths.
- `infra/live/prd/cloud-run-api/terragrunt.hcl:58` sets min instances 1, max 3,
  concurrency 40, and DB pool max 5 at line 77.
- Large files are not automatically performance issues; current largest app
  files are mostly UI primitives, locale tables, and attendee surfaces.

## Refactor Opportunities

### Measure GraphQL Auth Load

- **Severity:** Medium
- **Effort:** Medium
- **Impact:** API latency
- **Type:** Measurement/performance
- **Files:** `apps/api/src/core/graphql/context.ts`,
  auth session/user repositories
- **Problem:** Every authenticated operation pays auth DB read cost before
  resolver execution.
- **Recommendation:** Add safe timing/metrics first, then consider a combined
  lookup or leaner auth shape without weakening revocation.
- **Steps:** Measure; inspect query plans; add helper only if supported by data.
- **Risks:** Caching can undermine session revocation.
- **Verify:** Auth tests, latency logs, integration smoke.

### Keep Index Work Measurement-Driven

- **Severity:** Medium
- **Effort:** Medium
- **Impact:** DB performance
- **Type:** Database tuning
- **Files:** `packages/database/src/schema/*`,
  `packages/database/src/repositories/*`
- **Problem:** Adding indexes speculatively can harm write-heavy paths.
- **Recommendation:** Use query evidence and EXPLAIN before schema changes.
- **Steps:** Identify slow repository method; inspect current indexes; add
  migration only when justified.
- **Risks:** Extra indexes slow writes and migrations.
- **Verify:** `pnpm db:check`, repository integration tests, measured plan.

### Review Dashboard Cache Misses Before Component Optimization

- **Severity:** Low
- **Effort:** Medium
- **Impact:** Dashboard responsiveness
- **Type:** Measurement
- **Files:** `apps/dashboard/src/lib/graphql-cache/*`,
  module API hooks
- **Problem:** Cache-first is the default; user-perceived slowness may come from
  cache misses or invalidation gaps, not component size.
- **Recommendation:** Profile mutation/update flows before memoization or large
  component rewrites.
- **Steps:** Pick a workflow; observe network/cache behavior; adjust graphcache
  updates if needed.
- **Risks:** Premature memoization adds complexity.
- **Verify:** Manual workflow smoke and dashboard typecheck.

### Revisit Cloud Run Sizing With Real Load

- **Severity:** Low
- **Effort:** Medium
- **Impact:** Cost/latency
- **Type:** Operational tuning
- **Files:** `infra/live/prd/cloud-run-api/terragrunt.hcl`,
  `infra/live/prd/cloud-run-worker/terragrunt.hcl`
- **Problem:** Current settings are reasonable but unproven under event load.
- **Recommendation:** Keep defaults until load tests or production metrics show
  need.
- **Steps:** Record baseline; load test representative workflows; adjust
  concurrency/pool/max instances together.
- **Risks:** Raising concurrency without DB pool planning can create DB
  pressure.
- **Verify:** Load test, readiness, DB metrics.

## Dead Code / Unused Exports

Dead-code cleanup is not a primary performance lever. Remove unused exports for
maintainability first.

## Dependency Review

Dependency changes can affect bundle/image size. Measure before moving runtime
deps or adding libraries.

## Security Notes

Performance changes must preserve auth/session truth, CSRF, origin checks, and
redaction rules.

## Performance Notes

The highest-confidence performance candidate is auth-load measurement. Database
and dashboard optimizations need observed slow paths.

## Test Coverage Gaps

No performance test harness exists. Add targeted benchmarks only if a hot path
becomes important and stable enough to measure.

## Recommended Order

1. Measure auth load.
2. Profile dashboard workflow cache behavior.
3. Use EXPLAIN for slow repository methods.
4. Tune Cloud Run after real load data.

