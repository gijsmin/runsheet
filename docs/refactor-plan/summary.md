# Refactor Plan Summary

> **📍 Migrated to Linear — historical reference (2026-06-18).** This refactor plan is tracked in the **[Runsheet Production Readiness](https://linear.app/runsheet/initiative/runsheet-production-readiness-4aeecf7296c4)** initiative (Code Quality & Infrastructure projects). The safe phases (0–3 + the Phase-4 supply-chain pins) were **already implemented on this branch**; only the high-blast-radius rollouts remain open (RUN-579/580/581/576/573). See [docs/MIGRATED-TO-LINEAR.md](../MIGRATED-TO-LINEAR.md).

> **Second-pass review available.** An independent validation of this audit lives in
> [`claude-review.md`](claude-review.md), [`claude-validation-matrix.md`](claude-validation-matrix.md),
> [`claude-missed-opportunities.md`](claude-missed-opportunities.md), and
> [`claude-prioritized-roadmap.md`](claude-prioritized-roadmap.md). Read it before
> implementing — notably, **Quick Win #1 (remove `.codex/hooks`) is incorrect**: those
> hooks are wired via `.codex/hooks.json`; the fix is to register them in `knip.json`,
> not delete them. The review also adds two net-new high-value security findings
> (rate-limit `trustProxy`, missing CI supply-chain scanning) and corrects the
> `terraform` npm dependency claim.

This audit is documentation-only. It records concrete refactor opportunities
observed in the current repo and does not propose new product behavior or a new
architecture. It intentionally keeps the existing Runsheet conventions: inline
routes/resolvers, Drizzle repositories, gql.tada dashboard documents, no
service/facade/use-case/DI layer, and no hand edits to generated files or
migrations.

## Evidence

- `pnpm knip` currently exits 1 with 3 unused files, 51 unused exports, and 46
  unused exported types.
- `pnpm check:source-boundaries` passed: 1541 production source files scanned.
- `pnpm check:storybook-coverage` passed strict `packages/ui` coverage and
  reported advisory dashboard gaps.
- `pnpm check:pubsub-sync` passed: 5 topics across 2 channels, 4 handlers, and
  matching Terraform topics/subscriptions.
- `pnpm check:required-env` passed for the current dev Cloud Run stacks.
- File-size and safety scans were run with `rg`, `find`, `nl`, and a small
  one-off Node line counter; findings below cite actual paths.

## Executive Summary

The repo is in better shape than a broad refactor request might imply. The
largest risks are not missing abstractions; they are rollout state, operational
sharp edges, stale docs, and exported surfaces that have outgrown their current
call sites.

The highest-value work is to harden CSRF from report-only to enforce, make the
push-only worker path safer to operate, clean dead exports so Knip can become a
blocking gate, and bring docs/CI in line with the current Cloud Run and
dashboard deployment reality. Most UI work should remain local to
`apps/dashboard`, with Storybook coverage and small splits as the forcing
function. Most package work should reduce public export surfaces, not introduce
new shared layers.

## Top 10 Highest-Impact Refactors

1. **Finish CSRF enforcement rollout.** `apps/api/src/app/security/csrf.ts:6`
   hard-codes `CSRF_MODE` to `"report-only"` while the dashboard already sends
   `X-CSRF-Token` from `apps/dashboard/src/lib/urql-client.ts:56`.
2. **Require Pub/Sub push authentication when enabled in production.**
   `apps/worker/src/pubsub/register-pubsub-routes.ts:26` allows registration
   without `PUBSUB_GCP_PUSH_TOKEN`; the route then has no verifier.
3. **Make Knip blocking after cleanup.** `.github/workflows/ci.yml:43` runs
   `pnpm knip` with `continue-on-error: true`; current output is actionable.
4. **Align worker runtime docs with push-only reality.** `README.md:8` and
   `docs/dev/operating-manual.md:45` say the worker runs the domain-event relay,
   while `docs/pubsub-migration.md:82` says it is inactive and
   `apps/worker/src/server.ts` does not start it.
5. **Trim package and module public export surfaces.** Knip reports unused
   exports in `packages/validation/src/index.ts`, `packages/database/src/repositories/index.ts`,
   dashboard barrels, and API helpers.
6. **Improve dashboard deploy safety.** `.github/workflows/deploy-dashboard.yml:59`
   intentionally skips `check:gql`; manual deploys can publish a bundle against
   stale committed GraphQL artifacts.
7. **Harden Cloud Run API origin protection.** `infra/docs/networking.md:22`
   documents the default `*.run.app` bypass risk, and
   `infra/live/prd/cloud-run-api/terragrunt.hcl:55` keeps ingress public.
8. **Extend required-env coverage.** `scripts/check-required-env.mjs:53`
   checks dev stacks only and line 8 says bespoke validators are under-checked.
9. **Measure and optimize authenticated GraphQL request auth load.**
   `apps/api/src/core/graphql/context.ts:66` and line 74 read session and user
   rows for every authenticated GraphQL request before resolver execution.
10. **Refresh stale infrastructure docs.** `infra/README.md:5` says Cloud Run
    service stacks and deploy workflows are pending, but `.github/workflows/deploy.yml`
    and `infra/live/*/cloud-run-*` exist.

## Top 10 Quick Wins

1. Remove or re-register unused `.codex/hooks/*.mjs` files reported by Knip.
2. Unexport unused inline-edit barrel symbols from
   `apps/dashboard/src/components/inline-edit/index.ts`.
3. Make `invalidateEntityFieldVariants` internal in
   `apps/dashboard/src/lib/graphql-cache/invalidation.ts`.
4. Remove the exported `EarlyAccessPayload` type from
   `apps/web/src/components/site/EarlyAccessForm.tsx:21`.
5. Unexport `statusOrderValue` from
   `packages/database/src/repositories/attendees/query.ts:10`.
6. Trim unused validation exports listed by Knip from `packages/validation`.
7. Remove unused assigned-item mock constants from
   `apps/dashboard/src/modules/attendees/components/assigned-items/assigned-items.mock.ts`.
8. Convert unused exported repository input/result types to local types where
   only implementation files use them.
9. Use `pnpm --filter @runsheet/dashboard build` or add `check:gql` in
   `.github/workflows/deploy-dashboard.yml`.
10. Update `infra/README.md` and `docs/dev/operating-manual.md` to match the
    current push-only worker and Cloud Run deployment state.

## Biggest Risks

- CSRF is still report-only in code, so origin checking is carrying most browser
  mutation protection for unsafe methods.
- Push-only email and billing outbox flows have no poller fallback; publish
  failures require operational recovery.
- The private worker push endpoint can be configured without a shared token.
- Public Cloud Run API ingress can bypass Cloudflare until origin protection is
  implemented.
- Dashboard deploy can skip GraphQL validation even though API schema and
  dashboard typed operations are coupled.
- Direct app dependency placement is entangled with Docker bundling and hoisted
  runtime externals; moving deps blindly can break production images.
- Stale docs can mislead agents about worker runtime, Cloud Run status, and
  package inventory.

## Dependency Cleanup Summary

Knip did not report unused dependencies in the current run, but `knip.json`
contains large ignore lists for API and worker runtime dependencies. Some are
intentional because `@runsheet/builder` bundles workspace packages and leaves
third-party packages external, then Docker deploy hoists production externals.
Dependency cleanup should therefore audit ignored dependencies with the Docker
bundle model in mind rather than moving them mechanically.

## Dead-Code Cleanup Summary

Current dead-code work is concrete and safe to stage in small PRs:

- 3 unused files under `.codex/hooks/`.
- 51 unused exports, concentrated in dashboard helper barrels/mocks,
  `packages/validation`, and one database query helper.
- 46 unused exported types, concentrated in dashboard module types,
  repository input/result types, validation types, and one web form type.

The target state is `pnpm knip` passing locally and CI changing from advisory to
blocking.

## Roadmap By Phase

1. **Phase 1: No-risk docs and export cleanup.** Update stale docs, remove
   unused exported symbols, remove unused `.codex/hooks`, keep behavior unchanged.
2. **Phase 2: CI/tooling hardening.** Make dashboard deploy run GraphQL checks,
   extend required-env coverage, make Knip blocking after Phase 1 lands.
3. **Phase 3: Security rollout.** Make CSRF mode config-driven, exercise
   report-only telemetry, enforce in non-prod, then enforce in production.
4. **Phase 4: Worker reliability.** Require push token in production, document
   manual recovery, and reconcile domain-event relay docs/runtime.
5. **Phase 5: Dashboard maintainability.** Split current large attendee and
   cache/update surfaces locally, then add Storybook coverage for selected
   shared dashboard components.
6. **Phase 6: Performance measurement.** Instrument auth-load/query hot paths,
   review DataLoader coverage, and add targeted DB EXPLAIN notes only after
   measurements point to a query.

## Items Not To Change Yet

- Do not introduce service, facade, use-case, manager, or DI layers.
- Do not move domain-coupled dashboard components into `packages/ui` without a
  real second consumer.
- Do not add a backend for the marketing early-access form until product
  behavior is specified; the current component explicitly does not persist.
- Do not add a worker poller fallback without a specific async reliability spec.
- Do not change Drizzle ORM, GraphQL Yoga, urql, gql.tada, Biome, or Turbo as
  part of refactor cleanup.
- Do not hand-edit generated files or `packages/database/migrations/`.

