# CI/CD Refactor Plan

## Current Structure

- `.github/workflows/ci.yml` runs quality, integration, and production-smoke
  jobs.
- `.github/workflows/deploy.yml` handles Cloud Run API/worker plan, build,
  migration, apply, and smoke checks.
- `.github/workflows/deploy-dashboard.yml` deploys the dashboard to Cloudflare
  Pages.
- `.github/workflows/deploy-web.yml` deploys the marketing site to Cloudflare
  Pages.
- `.github/actions/setup-workspace/action.yml` installs pnpm/Node 24 and
  restores Turbo cache.

## Findings

- `.github/workflows/ci.yml:43` runs `pnpm knip` with `continue-on-error: true`.
- `.github/workflows/ci.yml:34` checks generated artifacts before typecheck.
- `.github/workflows/ci.yml:91` runs a production-smoke job that builds API,
  worker, and dashboard and hits readiness/health.
- `.github/workflows/deploy.yml:174` validates Pub/Sub and required env before
  mutation.
- `.github/workflows/deploy.yml:342` downloads Cloud SQL Auth Proxy via `curl`
  from a versioned URL without checksum verification.
- `.github/workflows/deploy-dashboard.yml:59` skips `check:gql` and runs
  `vite build` directly.

## Refactor Opportunities

### Make Knip Blocking After Cleanup

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Maintainability
- **Type:** CI hardening
- **Files:** `.github/workflows/ci.yml`, `knip.json`
- **Problem:** Dead-code scan is advisory even though current output is
  actionable.
- **Recommendation:** Clean current findings, then remove `continue-on-error`.
- **Steps:** Land dead-code cleanup; rerun Knip; change workflow; add note to
  summary docs.
- **Risks:** Knip can be noisy for generated or entrypoint patterns; keep
  explicit ignores for intentional cases.
- **Verify:** CI quality job and local `pnpm knip`.

### Restore Dashboard GraphQL Check In Deploy

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Release safety
- **Type:** Deploy hardening
- **Files:** `.github/workflows/deploy-dashboard.yml`,
  `apps/dashboard/package.json`
- **Problem:** Deploy builds with Vite only and trusts committed
  `graphql-env.d.ts`.
- **Recommendation:** Run `pnpm --filter @runsheet/dashboard check:gql` or the
  package `build` script before deploy, unless deploy latency proves excessive.
- **Steps:** Replace direct Vite command or add a preceding check; keep
  environment-specific `VITE_API_URL`.
- **Risks:** Manual deploys need API schema artifacts present.
- **Verify:** Manual dev deploy dry run and CI dashboard deploy.

### Verify Cloud SQL Proxy Download Integrity

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Supply-chain security
- **Type:** CI hardening
- **Files:** `.github/workflows/deploy.yml`
- **Problem:** Migration job downloads a binary with `curl` and runs it after
  `chmod`.
- **Recommendation:** Add checksum verification or use an official pinned setup
  action if available.
- **Steps:** Pin checksum for v2.14.1 or switch to official action; document
  update process.
- **Risks:** Checksums need maintenance during proxy upgrades.
- **Verify:** Deploy workflow migration step.

### Add Required-Env Parity To Plan Validation

- **Severity:** Medium
- **Effort:** Medium
- **Impact:** Release safety
- **Type:** CI/tooling
- **Files:** `.github/workflows/deploy.yml`, `scripts/check-required-env.mjs`
- **Problem:** Plan validation relies on a script that currently checks dev
  stacks only.
- **Recommendation:** Extend script first, then keep deploy validation calling
  it.
- **Steps:** See `infra.md`.
- **Risks:** False positives from intentional env differences.
- **Verify:** `pnpm check:required-env`.

## Dead Code / Unused Exports

CI itself has no dead-code findings. Knip's advisory status is the key issue.

## Dependency Review

GitHub actions are version-pinned by major version (`actions/checkout@v4`,
`docker/build-push-action@v6`, etc.). The binary curl step is the main supply
chain cleanup.

## Security Notes

Deploy uses Workload Identity Federation and deploys Cloud Run images by digest.
Add integrity verification for downloaded binaries.

## Performance Notes

Turbo cache is restored by a broad manifest hash. `turbo.json` makes root
`typecheck` depend on upstream builds; evaluate local latency before changing.

## Test Coverage Gaps

CI covers unit, integration, build, production-smoke, pubsub sync, required env,
source boundaries, generated artifacts, and advisory Knip. The dashboard deploy
workflow is missing GraphQL validation.

## Recommended Order

1. Clean dead exports and make Knip blocking.
2. Add dashboard deploy GraphQL check.
3. Verify Cloud SQL proxy download integrity.
4. Extend required-env coverage.

