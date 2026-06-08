# Missed Refactor Opportunities

Net-new findings from a second independent pass (four area deep-dives plus direct
verification). None of these duplicate Codex's audit; each was verified against
`file:line`. Items are ordered roughly by severity × impact. A compact table of
minor cleanups follows the full entries.

Two of these (#3 `terraform`, #8 action pinning) also **correct** specific Codex
claims — cross-referenced in `claude-review.md`.

---

## 1. Rate limiting keys on the raw socket IP with no `trustProxy`

- **Area:** API transport / auth
- **Severity:** high · **Effort:** small · **Impact:** high
- **Type:** security
- **Files:** `apps/api/src/app/build-app.ts:33-55`,
  `apps/api/src/core/http/rate-limit.ts:52-59,102-105`,
  `apps/api/src/modules/auth/routes/google-oauth-callback.ts:45`,
  `apps/api/src/modules/email/routes/unsubscribe.ts:15`,
  `apps/api/src/modules/auth/mutations/request-password-reset.ts:63`
- **Evidence:** The Fastify factory at `build-app.ts:33` sets `loggerInstance`,
  `genReqId`, `bodyLimit` but **never sets `trustProxy`** (`grep trustProxy
  apps/api/src` → 0 hits, verified). `@fastify/rate-limit@10.3.0` defaults its
  `keyGenerator` to `(req) => req.ip`, and no override is supplied anywhere
  (`grep keyGenerator` → 0 hits). Without `trustProxy`, Fastify derives `req.ip`
  from the socket peer, not `X-Forwarded-For`. In production the app sits behind
  Cloudflare → Cloud Run GFE (`infra/docs/networking.md:19-20`), so the socket
  peer is an infrastructure hop, not the client.
- **Problem:** Every limiter — auth mutations (10/min), verify-email (60/hr),
  refresh (30/min), OAuth, unsubscribe — keys on an address that is constant or
  near-constant across clients in production. Result: (a) brute-force /
  credential-stuffing protection on `login`/`resetPassword`/`verifyEmail` is
  bypassable because the limiter cannot tell attackers apart; (b) legitimate
  users share buckets, so a traffic spike trips the limit and locks everyone out
  (self-DoS). The `requestedIp` stored on password-reset rows is likewise wrong.
- **Recommendation:** Configure `trustProxy` for the actual ingress chain **and**
  derive the client IP from the correct position — but only once origin
  protection (Codex's infra.md item) lands, because otherwise a client can hit
  `*.run.app` directly with a spoofed `X-Forwarded-For` / `CF-Connecting-IP`.
  Prefer keying off a Cloudflare-verified header gated behind origin trust.
- **Steps:** (1) Decide trust depth for Cloudflare+GFE; (2) set `trustProxy` to
  the trusted hop count (not `true`) in the Fastify factory, or supply a custom
  `keyGenerator` that reads the verified client header; (3) add a test asserting
  two distinct `X-Forwarded-For` values land in distinct buckets; (4) sequence
  **after** origin protection so the header is trustworthy.
- **Risks:** `trustProxy: true` (naive) makes the limiter spoofable — worse than
  today. Must be the trusted-hops form and coupled with origin protection.
- **Verify:** Integration test with distinct forwarded IPs; manual check that
  `req.ip` resolves to the client behind the real ingress; re-confirm limits trip
  per-client.

---

## 2. No security scanning or dependency-update automation in CI

- **Area:** CI / supply chain
- **Severity:** high · **Effort:** small (audit step) → medium (CodeQL+Dependabot)
- **Impact:** high
- **Type:** security
- **Files:** `.github/workflows/*` (absence), no `.github/dependabot.yml`,
  `pnpm-workspace.yaml:4`
- **Evidence:** `grep -riE "codeql|pnpm audit|trivy|snyk|gitleaks|dependency-review|osv-scanner" .github/`
  → none (verified). No `.github/dependabot.yml`, `renovate.json` (verified
  absent). CI runs typecheck/lint/knip/unit/integration/smoke only. Combined with
  the Codex-noted `minimumReleaseAge: 0`, there is zero friction against a
  malicious or vulnerable dependency reaching the WIF-credentialed deploy
  pipeline.
- **Problem:** A poisoned transitive dependency or a committed secret would pass
  CI unflagged and flow to production (the deploy job holds GCP Workload Identity
  Federation creds and pushes prod images).
- **Recommendation:** Add a `pnpm audit --audit-level=high` CI step (zero new
  tooling) as the minimum; add CodeQL and Dependabot/Renovate as the fuller fix.
  This also subsumes Codex's standalone `minimumReleaseAge` discussion into one
  supply-chain workstream.
- **Steps:** (1) Add `pnpm audit` step (allow a documented ignore-list for
  unavoidable advisories); (2) enable Dependabot for npm + github-actions
  ecosystems; (3) optionally add CodeQL for JS/TS.
- **Risks:** `pnpm audit` can be noisy; needs an agreed severity threshold + an
  exceptions file to avoid blocking on unfixable transitive advisories.
- **Verify:** CI shows the audit step; introduce a known-vulnerable dev dep on a
  scratch branch and confirm it fails.

---

## 3. The root `terraform` npm package is the wrong, abandoned package

- **Area:** Root tooling / dependencies — **corrects Codex root-tooling.md**
- **Severity:** medium · **Effort:** small · **Impact:** medium
- **Type:** dependency
- **Files:** `package.json:56`, `knip.json:13-14`, `.tool-versions:4-5`
- **Evidence:** `node_modules/terraform/package.json` →
  `"description": "pre-processor engine that powers the harp web server"`, author
  `Brock Whitten` — an abandoned ~2016 HTML pre-processor, **not** HashiCorp
  Terraform. It pulls `ejs`. The real IaC toolchain is `.tool-versions:4-5`
  (`opentofu 1.12.1`, `terragrunt 1.0.6`) run via `jdx/mise-action`. Codex's
  `root-tooling.md:98` states *"`terraform` is ignored by Knip because it is used
  as a binary/tooling dep"* and `dependency-review.md` calls it a legitimate root
  dev dep — both **wrong**; `knip.json:13-14` ignores it, which is exactly why the
  collision went unnoticed.
- **Problem:** A name-collision dependency sits in the tree as pure dead weight
  and supply-chain surface, and Codex rationalized it as intentional.
- **Recommendation:** Remove `terraform` from `package.json` devDependencies and
  the two `knip.json` ignore entries; the `format:fix:tf` script uses the
  `terraform`/`tofu` **binary** (via mise), not the npm package.
- **Steps:** (1) `pnpm remove terraform`; (2) drop `ignoreBinaries`/
  `ignoreDependencies` `terraform` entries from `knip.json`; (3) run
  `pnpm format:fix:tf` to confirm the CLI still resolves via mise; (4) `pnpm knip`.
- **Risks:** If any script secretly shells out to the npm package's bin (it does
  not — verified no references), removal would break it. Low.
- **Verify:** `pnpm install --frozen-lockfile`, `pnpm format:fix:tf`, `pnpm knip`.

---

## 4. Two parallel i18n systems; the product app runs on a frozen en-only translator

- **Area:** Packages / i18n — **reframes Codex packages.md (docs nit → real debt)**
- **Severity:** medium · **Effort:** large · **Impact:** medium
- **Type:** architecture
- **Files:** `packages/i18n/src/types.ts:24` (`locales = ["en"]`),
  `packages/i18n/src/use-translation.ts:4-6` (no-op hook),
  `packages/i18n2/project.inlang/settings.json` (`["en","nl"]`),
  `packages/i18n2/messages/nl/web.json`; consumers: `@runsheet/i18n` →
  api+dashboard+email, `@runsheet/i18n2` → web only
- **Evidence:** Verified disjoint consumer sets (`grep -rl "@runsheet/i18n\""`
  vs `@runsheet/i18n2`): the dashboard, API, and transactional email all import
  the **en-only** hand-rolled translator (`locales = ["en"]`, comment: *"English
  is the only fully-translated locale today"*), whose `useTranslation` ignores
  React context entirely. The real multi-locale stack (paraglide, en+nl, URL/
  cookie strategy) is wired **only** to the lowest-traffic marketing site. The two
  use incompatible APIs and message formats; they are not a migration in progress.
- **Problem:** "Add Dutch to the app" is currently unscoped and large — it means
  either back-porting NL into the bespoke translator or migrating the dashboard +
  email onto i18n2. The `i18n` vs `i18n2` naming actively implies a v1/v2
  supersession that does not exist. Codex flagged this only as a missing
  package-list entry.
- **Recommendation:** Make a directional decision and record it (no code change
  implied): either declare i18n2 the target and track dashboard/email migration,
  or retire i18n2's approach back into the app stack. At minimum, rename for
  clarity (e.g. `i18n-app` / `i18n-web`) and document the split in the operating
  manual.
- **Steps:** (1) Write a one-page ADR on the target i18n direction; (2) update
  README/operating-manual to describe both stacks accurately; (3) defer any
  migration to a dedicated spec.
- **Risks:** A rename touches many imports; do it only alongside the ADR. A
  premature dashboard→paraglide migration is a large, behavior-sensitive change.
- **Verify:** ADR exists; docs match `pnpm-workspace.yaml`; consumer grep
  unchanged until a migration spec lands.

---

## 5. Email outbox worker and billing outbox worker duplicate the same engine (backoff already diverged)

- **Area:** Packages (email + billing)
- **Severity:** medium · **Effort:** large · **Impact:** medium
- **Type:** maintainability / architecture
- **Files:** `packages/email/src/worker/worker.ts:30-108` vs
  `packages/billing/src/outbox/worker.ts:98-176`;
  `email/src/worker/tick.ts` vs `billing/src/outbox/worker.ts:25-95`;
  `email/src/worker/process-one-by-id.ts` vs
  `billing/src/outbox/process-one-by-id.ts`;
  `email/src/worker/backoff.ts:10-19` vs `billing/src/outbox/retry.ts:4-11`
- **Evidence:** The worker lifecycle (`${hostname()}-${pid}-${uuid}` id,
  `timer`/`stopping`/`inFlight`/`resolveStopped` state machine, in-flight-guard
  `runTick`, graceful drain), the drain pass (reclaim-stale → `claimDue` in a tx →
  process → tally → `hasWork ? info : debug`), and the by-id trigger flow
  (`staleProcessingCutoff`, `claimById`, "still locked" throw vs "skipped" return)
  are near line-for-line identical across the two packages. The **backoff has
  already diverged**: email uses exponential `base*2^n` ± jitter; billing uses a
  fixed `[30s,2m,10m,1h,6h,24h]` table — concrete drift proof.
- **Problem:** A non-trivial transactional-outbox engine exists in two copies;
  fixes (including the poller-fallback gap Codex flagged) must be made twice and
  silently diverge.
- **Recommendation:** Extract the shared mechanics (lifecycle struct, reclaim→
  claim→drain skeleton, by-id claim/skip/throw, backoff) as plain generic
  functions in one package consumed by both. This is **not** a service/DI layer —
  per-domain `processRow`/`dispatch` stay separate. Idempotency/error handling are
  already correct in both (verified) — this is dedup, not a bug fix.
- **Steps:** (1) Factor the lifecycle + drain skeleton into a small shared module
  (likely `packages/pubsub` or a new tiny `outbox-core`); (2) parameterize
  `claimDue`/`processRow`/backoff; (3) migrate email, then billing; (4) reconcile
  backoff into one configurable strategy.
- **Risks:** Outbox is reliability-critical; migrate one domain at a time behind
  the existing integration tests. A shared abstraction that hides per-domain
  settle semantics would be worse than the duplication.
- **Verify:** Existing email/billing outbox integration tests stay green per step;
  `pnpm check:pubsub-sync`.

---

## 6. `build` turbo task omits the `SENTRY_*` env it reads (cache incorrectness)

- **Area:** Tooling (Turbo) — widens Codex's observability Sentry note
- **Severity:** medium (low in prod) · **Effort:** small · **Impact:** medium
- **Type:** performance / correctness
- **Files:** `turbo.json:13-27`, `packages/builder/src/node-bundle.ts:42-47`
- **Evidence:** The generic `build` task declares `outputs: ["dist/**"]` but no
  `env`, and there is no `globalEnv` (`grep globalEnv turbo.json` → none).
  `node-bundle.ts:45` branches on `SENTRY_AUTH_TOKEN` and embeds
  `SENTRY_RELEASE`/`SENTRY_ORG`/`SENTRY_PROJECT` via `sentryEsbuildPlugin`. The
  api/worker `build` is exactly this path.
- **Problem:** The build's output + side effects depend on `SENTRY_*`, but Turbo's
  cache key ignores them, so a cached `build` can be reused across differing
  `SENTRY_RELEASE` values → stale embedded release / missed sourcemap upload.
  Production Docker builds call the package script directly **without** Turbo cache
  (`.turbo` is dockerignored), so prod images are correct; local/CI
  `turbo run build` is cache-incorrect.
- **Recommendation:** Add
  `"env": ["SENTRY_AUTH_TOKEN","SENTRY_ORG","SENTRY_PROJECT","SENTRY_RELEASE"]`
  to the `build` task (or a `globalEnv`).
- **Steps:** (1) Add the env array; (2) `turbo run build` twice with differing
  `SENTRY_RELEASE` and confirm a cache miss.
- **Risks:** None meaningful; only widens the cache key.
- **Verify:** Turbo reports a cache miss when `SENTRY_RELEASE` changes.

---

## 7. CI `integration` job can pass with zero tests executed

- **Area:** CI / testing
- **Severity:** medium · **Effort:** small · **Impact:** medium
- **Type:** testing
- **Files:** `.github/workflows/ci.yml:56-89`,
  `apps/api/test/helpers/app.ts:68`, `apps/api/test/global-setup.ts:22-23`
- **Evidence:** Every API integration suite is gated by
  `describe.skipIf(!getTestDatabaseUrl())` (`app.ts:68`) and `global-setup.ts:23`
  returns early without a DB URL, so an unset `TEST_DATABASE_URL` silently skips
  **all** suites and the job is green. CI supplies the URL today (`ci.yml:75`),
  but there is no assertion that any integration test actually ran. (This is the
  CI-level twin of the documented local footgun in my memory note
  `running-integration-tests-locally`.)
- **Problem:** If the env wiring breaks (service rename, typo, Postgres health
  change), the `integration` job passes with 0 assertions and the regression
  ships.
- **Recommendation:** Fail the job when 0 integration tests execute — e.g. assert
  DB connectivity before the run, or check the reporter's executed count > 0.
- **Steps:** (1) Add a pre-step that connects to `TEST_DATABASE_URL` and fails
  loudly if it cannot; (2) optionally parse vitest output for executed count.
- **Risks:** None; strictly tightens the gate.
- **Verify:** Unset the URL on a scratch branch and confirm the job now fails
  instead of passing green.

---

## 8. Third-party GitHub Actions pinned to mutable tags, not SHAs

- **Area:** CI / supply chain — **nuances Codex ci-cd.md ("pinned by major = ok")**
- **Severity:** medium · **Effort:** medium · **Impact:** high
- **Type:** security
- **Files:** every `.github/workflows/*.yml`
- **Evidence:** All third-party actions use floating major tags —
  `actions/checkout@v4`, `docker/build-push-action@v6`, `dorny/paths-filter@v3`,
  `cloudflare/wrangler-action@v3`, `jdx/mise-action@v2`,
  `google-github-actions/auth@v2`, etc. (verified). `deploy.yml:39-43` grants
  `id-token: write` and holds GCP WIF + Cloudflare API tokens. Codex's `ci-cd.md`
  "Dependency Review" presents major-tag pinning as adequate.
- **Problem:** A tag-hijack or compromised action release executes inside the
  credentialed deploy/build context. Major-tag pinning is *mutable* and does not
  defend against this; SHA-pinning does.
- **Recommendation:** Pin third-party actions to commit SHAs (keep first-party
  `actions/*` and reputable vendor actions per policy), and use Dependabot
  (finding #2) to bump them. First-party GitHub-owned actions are lower risk if a
  pragmatic line is drawn.
- **Steps:** (1) Replace `@vX` with `@<sha>  # vX` for third-party actions in all
  workflows; (2) enable Dependabot `github-actions` updates.
- **Risks:** SHA pins need periodic bumps (Dependabot handles this).
- **Verify:** Re-run each workflow on a branch; confirm green with pinned SHAs.

---

## 9. Dashboard error maps branch on hard-coded English server message strings

- **Area:** Dashboard
- **Severity:** medium · **Effort:** medium · **Impact:** medium
- **Type:** architecture / maintainability
- **Files:** `apps/dashboard/src/modules/events/lib/event-membership-error-map.ts:8`,
  `apps/dashboard/src/modules/workspaces/roles/lib/role-error-map.ts:33-51`,
  `apps/dashboard/src/modules/workspaces/members/lib/member-error-map.ts:5-19`
- **Evidence:** `event-membership-error-map.ts:8`:
  `if (error?.message === "Event membership already exists")`. `member-error-map.ts`
  even keeps `OWNER_TARGET_MESSAGE_WITH_PERIOD` to tolerate a trailing-period
  variant — proof the coupling is already fragile.
- **Problem:** The dashboard branches on free-text API error *messages*. Any
  backend copy edit (even a period) silently degrades these to the generic
  fallback with no compile-time signal. The structured contract is
  `extensions.code` (which `AppError.code` exposes and most branches already use);
  several of these cases lack a dedicated code, so part of the fix is a backend
  gap.
- **Recommendation:** Add stable error codes for the message-only cases on the
  backend, then match on `code` in the dashboard maps. Coordinate the two sides.
- **Steps:** (1) Inventory the message-only branches; (2) add codes to the
  corresponding API errors; (3) switch dashboard maps to code matching; (4) keep
  message fallback only as last resort.
- **Risks:** Cross-cutting (api + dashboard); sequence behind a small spec so
  codes are stable.
- **Verify:** Edit a server message string and confirm the dashboard still maps
  the error (code-based), not the fallback.

---

## 10. CI never verifies formatting (`biome lint` ≠ `biome check`)

- **Area:** CI / DX
- **Severity:** low-medium · **Effort:** small · **Impact:** medium
- **Type:** DX
- **Files:** `.github/workflows/ci.yml:40-41`, per-package `"lint": "biome lint ."`
- **Evidence:** CI's only style step is `pnpm lint` → `biome lint .` (lint rules
  only). The formatter runs only under non-CI scripts (`package.json:43`
  `"check": "biome check ."`). `grep "biome check" .github/workflows/` → none. No
  git-hook tooling exists; per CLAUDE.md, formatting is enforced by
  `.claude/hooks/*.mjs`, which fire only for Claude Code edits — not Codex, not
  manual commits.
- **Problem:** Mis-formatted code can merge to main despite a strict Biome
  formatter config.
- **Recommendation:** Change the CI step to `pnpm check` (lint + format) or add a
  dedicated `biome check` / `--error-on-warnings` step.
- **Steps:** (1) Swap/extend the CI lint step; (2) run `pnpm check:write` once to
  normalize any drift before turning it on.
- **Risks:** May surface existing drift on first run — fix in the same PR.
- **Verify:** Introduce a formatting violation on a branch; CI fails.

---

## 11. `refactor-progress/` is a stale, contradictory parallel refactor tree Codex never mentions

- **Area:** Docs / repo hygiene
- **Severity:** medium · **Effort:** small · **Impact:** medium
- **Type:** maintainability
- **Files:** `refactor-progress/*` (24 tracked files), `refactor-progress/index.md`
- **Evidence:** `refactor-progress/` is a git-tracked, checklist-based refactor
  effort marked **100% "Complete"** across 23 areas, with a baseline asserting
  *"`pnpm knip` - passed with no output/findings"* (`index.md:132`) and a checked
  "Knip completed" in its definition of done. But knip now **fails** (3/51/46),
  and the dead exports live in exactly the attendee/notes areas touched by the
  recent feature commits (`add notes table`, `more notes > remarks`, `work on
  attendee assigning`). Neither doc tree references the other; Codex's
  `documentation.md` lists older `docs/dev/*refactor*` files but not this
  root-level tree.
- **Problem:** Two parallel refactor doc trees with contradictory truth: one
  claims "all reviewed, knip clean", the live repo and the *other* tree
  (`docs/refactor-plan/`) say otherwise. This misleads anyone navigating the repo
  and obscures that a prior cleanup **regressed** — which is itself the strongest
  argument for making knip blocking.
- **Recommendation:** Either delete `refactor-progress/` (its effort is superseded
  by `docs/refactor-plan/`) or add a clear "superseded / historical, knip has
  since regressed" banner to `index.md`. Fold it into Codex's "mark historical
  refactor docs" item.
- **Steps:** (1) Decide delete vs mark-historical with the owner; (2) if kept, add
  the banner and cross-link to `docs/refactor-plan/`; (3) note the regression as
  evidence in the knip-blocking PR.
- **Risks:** Deleting loses the per-file review record; a banner is the safer
  default.
- **Verify:** `grep -rl "refactor-progress" docs` resolves; no contradictory
  "knip passed" claim remains unqualified.

---

## 12. `@runsheet/events` is entirely dormant (zero producers, relay never started)

- **Area:** Packages — extends Codex worker.md (relay dormant)
- **Severity:** low · **Effort:** medium · **Impact:** low
- **Type:** dead-code
- **Files:** `packages/events/src/publish-domain-event.ts:9-21`,
  `apps/worker/src/events/relay.ts:74`, `apps/worker/src/events/dispatcher.ts`
- **Evidence:** Verified `grep publishDomainEvent apps packages` (excl. package +
  tests) → **zero** callers; `createDomainEventRelay` appears only at its own
  definition; `@runsheet/events` is imported at runtime only by the dormant
  relay/dispatcher. So both the producer side and the consumer wiring are dead,
  not just the relay loop Codex noted.
- **Problem:** The whole package + worker relay/dispatcher + the `domainEvents`
  repository methods are carried, typechecked, and tested but never exercised.
- **Recommendation:** Make it a conscious choice: keep as documented scaffolding
  for a planned migration, or remove the package + worker wiring. Do **not**
  silently leave it ambiguous. (Its `drizzle-orm`/`postgres` devDeps are correctly
  placed — only the integration test uses them.)
- **Steps:** If keeping: add a one-line "intentionally dormant, see
  pubsub-migration.md" note to `packages/events/README` or index. If removing:
  delete package + `apps/worker/src/events/*` + dead repo methods; `pnpm knip`;
  `pnpm check:pubsub-sync`.
- **Risks:** Removal loses migration scaffolding; align with the pubsub-migration
  plan before deleting.
- **Verify:** `pnpm typecheck`, `pnpm check:pubsub-sync`, `pnpm test`.

---

## 13. `.codex/hooks.json` uses hardcoded machine-specific absolute paths

- **Area:** Agent config — **corrects Codex dead-code.md / root-tooling.md**
- **Severity:** low · **Effort:** small · **Impact:** low-medium
- **Type:** DX / maintainability
- **Files:** `.codex/hooks.json:9,18,29`, `knip.json:12`,
  `scripts/check-agent-parity.mjs`
- **Evidence:** All three hook commands are absolute:
  `node '/Users/gijs/Projects/runsheet/.codex/hooks/enforce-agent-scope.mjs'`
  etc. — hardcoded to this user's home dir, while `.claude/settings.json` uses
  `${CLAUDE_PROJECT_DIR}/.claude/hooks/...`. Separately, the hooks are wired and
  active (so Codex's "remove unused `.codex/hooks`" is wrong, see review
  §Incorrect); knip flags them only because `knip.json:12` registers
  `.claude/hooks/*.mjs` as `entry` but omits `.codex/hooks/*.mjs`. And
  `check-agent-parity.mjs` checks `.codex/agents` vs `.claude/agents` but **not**
  the hooks — so this drift went uncaught.
- **Problem:** `.codex/hooks.json` is broken for every other developer/machine/CI;
  the hooks (the Codex-side guardrails the repo deliberately maintains) silently
  no-op off this machine. Two latent issues: non-portable paths + a knip
  false-positive + a parity-check blind spot.
- **Recommendation:** (1) Replace the absolute paths with whatever the Codex hook
  runtime supports for project-relative resolution (verify the exact substitution
  token against Codex's hook config schema before committing — `needs-more-evidence`
  on the precise replacement); (2) add `.codex/hooks/*.mjs` to `knip.json`
  root `entry`; (3) extend `check-agent-parity.mjs` to also diff `.codex/hooks`
  vs `.claude/hooks`.
- **Steps:** Confirm Codex's path-variable support → edit `hooks.json` → add knip
  entry → extend parity check → `pnpm knip` (3 false unused-files disappear) →
  `pnpm ai:check`.
- **Risks:** If Codex's hook config does **not** support a project-relative token,
  the path must stay absolute — in which case document the limitation rather than
  ship a machine-specific file. Verify first.
- **Verify:** `pnpm knip` reports 0 unused files; parity check covers hooks;
  hooks resolve from a fresh clone path.

---

## 14. Worker/API manifests declare phantom direct dependencies

- **Area:** Dependencies — complements Codex dependency-review.md
- **Severity:** low · **Effort:** small · **Impact:** low
- **Type:** dependency
- **Files:** `apps/worker/package.json` (`react`, `react-email`, `stripe`,
  `resend`, `drizzle-orm`, `postgres`), `apps/api/package.json` (`react`,
  `react-email`), `knip.json:30-37,44-68`
- **Evidence:** `grep "from \"<mod>\"" apps/worker/src` → 0 direct imports for all
  six; the worker Dockerfile itself says *"worker has no direct npm deps; all
  external runtime deps come transitively from the bundled @runsheet/* packages"*
  (`Dockerfile:30-31`). knip's per-app `ignoreDependencies` lists mask the drift.
- **Problem:** App manifests misrepresent the dependency graph; the knip
  ignore-lists make the drift permanent (if `@runsheet/email` dropped `resend`,
  the worker manifest would still claim it). **Caveat (sides with Codex's
  caution):** because Dockerfiles run `pnpm deploy --prod --node-linker=hoisted`,
  some of these may be required for the externalized bundle's runtime resolution —
  so this is *not* a blind prune.
- **Recommendation:** Audit one family at a time against an actual Docker build
  (exactly Codex's `dependency-review.md` method); move ownership to the packages
  that import them only when the image still boots.
- **Steps:** Per dep: remove from app manifest → `docker build` api/worker →
  production-smoke → update knip ignore.
- **Risks:** Runtime external resolution can fail only after bundling — never
  prune without a Docker build.
- **Verify:** API/worker Docker build + `/readiness` smoke per change.

---

## 15. `coerceAppError` helper exists but is hand-rolled inline in ~10 dashboard files

- **Area:** Dashboard
- **Severity:** low · **Effort:** small · **Impact:** low
- **Type:** cleanup
- **Files:** `apps/dashboard/src/lib/app-error.ts:124` (helper) +
  `member-details-tab.tsx:164,313`, `transfer-ownership-settings-dialog.tsx`,
  `use-workspace-settings-form.ts`, `role-*` (4 files), `leave-workspace-dialog.tsx`,
  `invitation-details-tab.tsx`, `use-event-settings-form.ts`
- **Evidence:** `app-error.ts:124` exports
  `coerceAppError = (e) => isAppError(e) ? e : extractAppError(e)`, used correctly
  in ~40 sites. The 10 files above instead inline
  `const appError = isAppError(caught) ? caught : extractAppError(caught)` (19
  occurrences), importing both helpers where one would do.
- **Problem:** Duplicated logic an exported helper already encapsulates;
  inconsistent import surface.
- **Recommendation:** Mechanical find-replace to `coerceAppError`.
- **Steps:** Replace the inline ternary; drop now-unused `extractAppError`/
  `isAppError` imports; `pnpm --filter @runsheet/dashboard typecheck`.
- **Risks:** None.
- **Verify:** Dashboard typecheck + `grep` shows the inline pattern gone.

---

## Minor cleanups (verified, low priority)

Each verified against `file:line`; compact form to avoid bloat. Same template
fields apply (recommendation = "do the obvious small change"; verify = local
typecheck/knip unless noted).

| # | Title | Area | Sev | Type | Files / Evidence |
|---|---|---|---|---|---|
| 16 | Stray tracked PNGs at repo root | repo hygiene | low | dead-code | `notes-default.png`, `related-row-empty.png` are git-tracked, unreferenced (verified `grep` = 0 refs), added in `c8b897d`. Move to a design folder or remove. |
| 17 | README omits `@runsheet/config` | docs | low | maintainability | `README.md:14-16` lists 10 packages, missing builder, config, i18n2. Codex flagged only builder+i18n2 — add `config`. |
| 18 | 22× unique-violation catch boilerplate | API | low | maintainability | `create-item.ts:111`, `update-item.ts:273`, +20 more mutations repeat `isUniqueViolation(err) → ApiError(...); mapPostgresError(err) ?? err`. A `mapUniqueViolation(err,{code,message,path?})` helper in `core/db/errors.ts` collapses each + centralizes the easy-to-forget fallthrough. |
| 19 | `File.urlExpiresAt` inconsistent with `File.url` + swallowed presign error | API | low | maintainability | `files/resolvers.ts:44-63`: `url` returns `null` on presign failure (empty `catch`, no log) while `urlExpiresAt` always returns a future date — client can get `url:null` + non-null expiry. Make the pair consistent; log the presign failure. |
| 20 | `as AttendeeStatusGroup` casts bypass an existing guard | Dashboard | low | maintainability | `attendees-list-table.tsx:105` + 4 sites cast the GraphQL `String` status without using the existing `isRenderedStatus` guard (`status-groups.ts:23`). Route through the guard. |
| 21 | Label-key helpers return `string` → `as TranslationKey` casts | Dashboard | low | DX | `relation-type.ts:31` etc. return `string`, forcing 8 `as TranslationKey` casts at render (keys not checked vs catalog). Use template-literal return types or a typed boundary lookup. |
| 22 | Docker base images pinned by tag not digest | Infra | low-med | security | `apps/api/Dockerfile:9,54`, `apps/worker/Dockerfile:9,50` — `node:24-bookworm-slim` + `distroless/nodejs24-debian12:nonroot` are mutable. Pin `@sha256:` (Dockerfiles are otherwise exemplary: distroless nonroot, HEALTHCHECK, no secret layers). |
| 23 | `pino-pretty` is a prod dependency but only loaded outside prod | Packages | low | dependency | `observability/src/logger.ts:70` guards `environment !== "production"` before `require("pino-pretty")`; it sits in `dependencies`. Move to `devDependencies` (the lazy `require` already handles local). Verify image footprint after esbuild externalization. |
| 24 | `pubsub` imports `zod` directly vs the `@runsheet/validation` convention | Packages | low | DX | `pubsub/src/envelope.ts:2` etc. import `z` from `zod` + declare own `zod` dep, while billing/email use `@runsheet/validation`'s re-exported `z`. Standardize or document the intentional decoupling. |
| 25 | `render.ts` `payload as any` | Packages | low | maintainability | `email/src/render.ts:77,82` erase the entry↔payload union with `as any` (biome-ignored, schema-validated above). A typed registry lookup would restore the check. Contained risk. |
| 26 | `sidebar-nav.tsx` repeats the `<Link>` block 4× | Dashboard | low | cleanup | `sidebar-nav.tsx:201-270`: three near-identical optional-param `<Link>` branches; hoist the shared `params`/`aria-current` and key `search` by route. TanStack typing resists full collapse — partial only. |
| 27 | `verify-email.tsx` hosts two parallel landing flows (296 LOC) | Dashboard | low | maintainability | `routes/_auth/verify-email.tsx:59-148,149+`: two ~85-line token→auto-submit→retry→result components. Pure state already extracted; a shared `<TokenLandingFlow>` shell would collapse the duplication. Soft split. |
| 28 | Biome `warn`-level rules never fail CI | Tooling | low | maintainability | `biome.json:72,77,80,98` set `noConsole`/`noUnusedVariables`/`noAccumulatingSpread`/`noNestedComponentDefinitions` to `warn`; CI lacks `--error-on-warnings`. Unused locals are backstopped by tsconfig; `noConsole`/`noAccumulatingSpread` are unenforced. Promote or add the flag. |

## Cleared concerns (checked, NOT findings — recorded so they aren't re-raised)

- **`.env` secret leak:** none. `.env` is untracked and gitignored
  (`.gitignore:18`); only `.env.example` files are tracked. Good hygiene.
- **Production `any` / `@ts-ignore`:** **zero** `@ts-ignore`/`@ts-expect-error`
  and zero `TODO/FIXME` in production `apps`/`packages` src (verified by grep) —
  validates Codex's light treatment of unsafe-cast concerns. The few `as`
  casts are idiomatic (Stripe union-narrowing, generic-context erasure in
  `data-table-context.tsx`, the centralized `zod-resolver.ts` overload fix).
- **GraphQL error masking:** on. `core/graphql/server.ts:47` sets
  `maskedErrors: { maskError: maskGraphQLError }`; internals masked in prod.
- **File-upload validation:** solid. `complete-file-upload.ts` checks size
  (content-length vs declared vs `storage.maxBytes`) and MIME magic bytes.
- **Authorization & workspace isolation:** consistently enforced across resolvers,
  mutations, field resolvers, and file-linking; workspace context derived from DB
  rows, never client input (API deep-dive confirmed).
- **config secret-safety, pubsub/events envelope "duplication", WORKER_/API_
  prefix resolution, observability `require("pino-pretty")`, tsconfig strictness:**
  all checked and clean (package + infra deep-dives).
