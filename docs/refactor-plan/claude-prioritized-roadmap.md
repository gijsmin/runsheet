# Prioritized Refactor Roadmap

A single sequenced worklist merging Codex's audit with this second pass. It
de-duplicates the per-area docs (see the overlap table in `claude-review.md`) and
folds in the net-new findings (`claude-missed-opportunities.md`, referenced as
`MO#`). Codex sources are cited by doc.

Sequencing principle: **validate the corrections first**, then land the safe
no-behavior cleanup that unblocks a blocking knip gate, then the high-impact
cleanup, then structural work, then the security/hardening that needs careful
rollout, then optional polish. Security items are phased by *rollout risk*, not by
importance — the two highest-value findings (rate-limit, supply-chain scanning)
appear in Phase 1 (the scanning add) and Phase 4 (the rate-limit rollout) because
they differ in blast radius.

---

## Phase 0: Validate before changing

Items needing human confirmation or a quick fact-check before any edit.

| Item | Area | Source | Files | Why now | Risk | Verification |
|---|---|---|---|---|---|---|
| Confirm `.codex/hooks` are active, not dead | agent config | MO#13; corrects dead-code.md | `.codex/hooks.json`, `knip.json:12` | Codex's plan says "remove"; the wiring says "keep". Resolve before touching knip. | Removing would disable Codex guardrails | Read `.codex/hooks.json`; confirm 3 hooks wired (done in this review). |
| Verify the `terraform` npm package is the wrong one | dependencies | MO#3; corrects root-tooling.md | `package.json:56`, `node_modules/terraform/package.json` | A Codex "no cleanup" item is actually a removable dep. | Misreading would remove a real tool | `cat node_modules/terraform/package.json` (done: harp HTML engine). |
| Decide `refactor-progress/` fate (delete vs mark historical) | docs | MO#11; documentation.md | `refactor-progress/*` | Two contradictory refactor trees confuse all later work. | Deleting loses review history | Owner decision; confirm no other doc depends on it (`grep` done: none). |
| Confirm Codex hook-path variable support | agent config | MO#13 | `.codex/hooks.json` | The path fix depends on what the Codex runtime substitutes. | Wrong token leaves hooks broken | Check Codex hook-config schema for a project-relative token. |
| Decide `@runsheet/events` keep-as-scaffolding vs remove | packages | MO#12; worker.md | `packages/events/*`, `apps/worker/src/events/*` | Affects whether later cleanup deletes or documents it. | Removing loses migration scaffolding | Confirm zero producers (done) + align with pubsub-migration plan. |

---

## Phase 1: Safe quick wins

Small, low-risk, no behavior change. Lands the cleanup that makes knip blockable.

| Item | Area | Source | Files | Why now | Risk | Verification |
|---|---|---|---|---|---|---|
| Register `.codex/hooks/*.mjs` in knip `entry` | tooling | MO#13; corrects dead-code.md | `knip.json:12` | Removes 3 false "unused files" the correct way. | None | `pnpm knip` → unused files 0. |
| Fix `.codex/hooks.json` hardcoded paths | agent config | MO#13 | `.codex/hooks.json:9,18,29` | Hooks no-op off this machine today. | If no relative token, document instead | Hooks resolve from a fresh clone path. |
| Remove unused exports/types (51+46) | dead-code | dead-code.md, validation/database/dashboard/api/web .md | per knip report | Prereq for blocking knip; safe. | Shared pkg exports may be expected by stories — check both | `pnpm knip`, `pnpm typecheck`, package tests. |
| Make `invalidateEntityFieldVariants` local | dashboard | dashboard.md, summary | `graphql-cache/invalidation.ts:15` | Used only internally (51,76). | None | `pnpm knip`, dashboard typecheck. |
| Remove `terraform` npm dep + knip ignores | dependencies | MO#3 | `package.json:56`, `knip.json:13-14` | Dead weight + supply-chain surface. | Low (no code refs) | `pnpm install --frozen-lockfile`, `pnpm format:fix:tf`, `pnpm knip`. |
| Remove/relocate stray root PNGs | repo hygiene | MO#16 | `notes-default.png`, `related-row-empty.png` | Unreferenced tracked artifacts. | None | `grep` shows 0 refs (done); `git rm`. |
| Add `pnpm audit --audit-level=high` to CI | security | MO#2 | `.github/workflows/ci.yml` | Zero-tooling supply-chain floor; high value, low effort. | Noisy advisories — add an exceptions file | CI step present; known-vuln dep fails on a scratch branch. |
| Add `SENTRY_*` env to turbo `build` | tooling | MO#6; observability.md | `turbo.json:13-27` | One-line cache-correctness fix. | None | `turbo run build` cache-misses on `SENTRY_RELEASE` change. |
| Fail CI integration job on 0 tests | testing | MO#7 | `ci.yml:56-89` | Closes a silent false-green. | None | Unset `TEST_DATABASE_URL` on a branch → job fails. |
| CI verifies formatting (`pnpm check`) | DX | MO#10 | `ci.yml:40-41` | Format only enforced by Claude hook today. | First run may surface drift | `pnpm check:write` once, then CI fails on a violation. |
| Refresh stale docs (worker relay, infra status, inventory incl. `config`) | docs | worker/infra/documentation/packages .md, MO#17 | README.md:7-8,14; operating-manual.md:45; infra/README.md:5 | Agents are actively misled today. | None | `rg "DOMAIN_EVENTS_RELAY|pending"`; lists match `pnpm-workspace.yaml`. |
| Resolve `refactor-progress/` per Phase 0 | docs | MO#11 | `refactor-progress/*` | One source of refactor truth. | Deleting loses history → prefer banner | No unqualified "knip passed" claim remains. |

---

## Phase 2: High-impact cleanup

Medium-sized, clear payoff. Turn the advisory gate into a real one.

| Item | Area | Source | Files | Why now | Risk | Verification |
|---|---|---|---|---|---|---|
| Make Knip blocking | tooling/CI | ci-cd.md, root-tooling.md, dead-code.md, summary | `ci.yml`, `knip.json` | After Phase 1, output is clean; the `refactor-progress` regression proves advisory is insufficient. | Knip noise after generated/tooling changes — keep explicit ignores | CI quality job + local `pnpm knip` exit 0. |
| `coerceAppError` find-replace (10 files) | dashboard | MO#15 | `lib/app-error.ts:124` + 10 call sites | Mechanical de-dup of an existing helper. | None | Dashboard typecheck; inline pattern gone. |
| Extract `mapUniqueViolation` helper (22 sites) | API | MO#18 | `core/db/errors.ts` + 22 mutations | Centralizes the easy-to-forget `mapPostgresError ?? err` fallthrough. | Behavior must stay identical per site | API unit + integration tests. |
| Fix `File.url`/`urlExpiresAt` inconsistency + log presign failure | API | MO#19 | `files/resolvers.ts:44-63` | Contract correctness + observability of storage failures. | None (additive) | File resolver tests; confirm `url:null` ⇒ `urlExpiresAt:null`. |
| Route attendee status through existing guard | dashboard | MO#20 | `attendees-list-table.tsx:105` +4 | Removes unchecked `string→enum` casts where a guard exists. | None | Dashboard typecheck. |
| Prune `pino-pretty` to devDependencies | dependencies | MO#23 | `observability/package.json` | Dev-only printer ships in prod closure. | Verify image footprint post-externalization | Worker/api Docker build + prod-smoke. |
| Promote selected dashboard Storybook coverage | testing | dashboard.md, testing.md | `storybook-coverage.config.mjs` + stories | Incremental visual safety net. | Provider-heavy shells are poor strict candidates | `pnpm check:storybook-coverage`. |

---

## Phase 3: Architecture and boundaries

Larger, structural. All are plain-function extractions or recorded decisions — no
service/facade/DI layers.

| Item | Area | Source | Files | Why now | Risk | Verification |
|---|---|---|---|---|---|---|
| De-duplicate email↔billing outbox engine | packages | MO#5 | `email/src/worker/*`, `billing/src/outbox/*` | Largest duplication; backoff already diverged. | Reliability-critical — migrate one domain at a time behind integration tests | Email then billing outbox integration tests stay green; `pnpm check:pubsub-sync`. |
| Record i18n direction (ADR) + clarify naming | packages | MO#4; packages.md | `packages/i18n*`, operating-manual | Product app is on a frozen en-only translator; "add Dutch" is unscoped. | A rename touches many imports; a dashboard migration is large | ADR exists; docs accurate; defer migration to its own spec. |
| Dashboard error maps → match on `code` (needs backend codes) | dashboard + API | MO#9 | `*-error-map.ts`, API errors | Brittle English-string matching silently degrades error copy. | Cross-cutting; needs stable codes first | Edit a server message; dashboard still maps via code. |
| Split attendee assigned-items surfaces when next touched | dashboard | dashboard.md | `assigned-items/*.tsx` (490/365/294) | Opportunistic; only when modifying the feature. | Over-splitting hides the workflow | Dashboard typecheck; helper tests for extracted pure logic. |
| Audit ignored API/worker deps vs Docker (phantom deps) | dependencies | MO#14; dependency-review.md, packages.md | app manifests, `knip.json`, Dockerfiles | Manifests misrepresent the graph; resolve with Codex's Docker-verified method. | Runtime external resolution fails only after bundling — never blind-prune | Per-dep Docker build + `/readiness` smoke. |

---

## Phase 4: Security and production hardening

Higher blast radius; needs careful rollout and infra coordination.

| Item | Area | Source | Files | Why now | Risk | Verification |
|---|---|---|---|---|---|---|
| Cloud Run API origin protection | infra/security | security.md, infra.md | `terragrunt.hcl:55`, `networking.md`, API hooks | Documented accepted-deferred risk; also a prerequisite for trusting forwarded IPs. | Misconfigured header blocks all traffic | Direct `*.run.app` → 403; Cloudflare domain → 200. |
| Rate-limit `trustProxy` + correct client-IP keying | API/security | MO#1 | `build-app.ts:33-55`, `core/http/rate-limit.ts` | Limiters are ineffective behind the proxy today. **Sequence after origin protection** so forwarded headers are trustworthy. | Naive `trustProxy:true` is spoofable — use trusted-hops form | Test: distinct forwarded IPs → distinct buckets; limits trip per-client. |
| CSRF: config-driven mode → enforce | API/security | api/auth/security/testing .md | `csrf.ts:6,112`, `app/config`, dashboard `csrf.ts`, `urql-client.ts` | Highest-value existing item; verifier already built and parameterized. | Premature enforce blocks dashboard POSTs if bootstrap cookie missing — fix the `csrf.ts:112` swallow | Enforce-mode integration tests (graphql + REST + exempt routes); dashboard smoke. |
| Require worker push token in production | worker/security | worker.md, security.md | `config/pubsub-push.ts`, `register-pubsub-routes.ts`, worker infra | Internal endpoint can be unauthenticated when enabled. | Deploys fail until secret is wired | Worker config test (enabled-without-token in prod) + `pnpm check:required-env` + deploy smoke. |
| SHA-pin third-party GitHub Actions | CI/security | MO#8; corrects ci-cd.md | `.github/workflows/*` | Credentialed pipeline on mutable tags. | SHA pins need bumps — pair with Dependabot | Workflows green with pinned SHAs. |
| Pin Docker base images by digest | infra/security | MO#22 | both Dockerfiles | Reproducibility + upstream-retag defense. | Digests need periodic bumps | Image builds; digest recorded. |
| Enable Dependabot + (optional) CodeQL | CI/security | MO#2 | `.github/dependabot.yml` | Automates dep + action updates; completes the supply-chain story. | PR volume — scope ecosystems | Dependabot opens update PRs. |
| Cloud SQL proxy checksum + `minimumReleaseAge` | CI/supply-chain | ci-cd.md, security.md, dependency-review.md | `deploy.yml:349`, `pnpm-workspace.yaml:4` | Cheap insurance on an official-but-unverified download + new-version exposure. | Checksums/age need maintenance | Migration job runs with verified checksum. |
| Push-only recovery runbook + log signals | worker/obs | worker.md, observability.md | `docs/pubsub-migration.md`, handlers | The no-poller design (correctly kept) needs documented recovery. | Runbook must not embed live secrets/IDs | Docs review; `pnpm check:pubsub-sync`. |

---

## Phase 5: Optional future improvements

Useful but not urgent; mostly guardrails and measurement. **Do not action now.**

| Item | Area | Source | Files | Why (defer) | Risk | Verification |
|---|---|---|---|---|---|---|
| Measure GraphQL auth load | performance | api/auth/performance .md | `context.ts:66,74` | Two indexed PK lookups — cheap; act only if latency data points here. | Caching weakens revocation | Timing logs; no token logging. |
| Extend required-env to prd stacks | CI/infra | ci-cd.md, infra.md | `check-required-env.mjs` | Known limitation, prod-smoke backstop exists. | Prd intentional differences → false positives | `pnpm check:required-env`. |
| Manual-deploy `codegen:check` for dashboard | CI | ci-cd.md | `deploy-dashboard.yml` | CI `codegen:check` already guards committed artifacts. | Manual deploys need API schema present | Manual deploy dry-run. |
| Refresh-rotation lock-in test | auth | auth.md | `refresh.test.ts` | Behavior already implemented + documented; just pin it. | None | Refresh route test. |
| Promote remaining `warn` Biome rules / `--error-on-warnings` | tooling | MO#28 | `biome.json` | tsconfig backstops unused locals; residual is low. | Surfaces existing warnings | `pnpm check`. |
| Split graphcache updates / DatePicker / sidebar when touched | dashboard/ui | dashboard.md, ui.md | respective files | Cohesive today; split only alongside behavior work. | Premature splitting adds files | Typecheck + storybook coverage. |
| Cloud SQL HA trigger doc; Cloud Run sizing review | infra/perf | infra.md, performance.md | terragrunt + infra docs | Reasonable defaults; change only on load/cost evidence. | Premature HA/scale = cost | Docs review; load test before tuning. |
| Standardize `pubsub` on `@runsheet/validation` `z` | DX | MO#24 | `pubsub/src/*` | Minor consistency; may be intentional decoupling. | Coupling transport infra to domain barrel | Package typecheck. |
| `verify-email`/`sidebar-nav` local de-dup | dashboard | MO#26,27 | respective files | Cosmetic; do when next editing. | TanStack typing resists full collapse | Dashboard typecheck. |

---

## Guardrails — keep as review habits, not tasks

Codex's "keep/measure/only-when-touched" items are correct *non-actions*. Collect
them here so they don't inflate the backlog: keep domain wrappers out of
`packages/ui`; keep the marketing form non-persisting until a spec; keep redaction
updated when adding sensitive fields; keep the raw-tx `db` escape hatch monitored;
avoid speculative indexes; keep the build-script allowlist minimal; don't add
service/facade/DI layers. These belong in PR review, not a roadmap phase.
