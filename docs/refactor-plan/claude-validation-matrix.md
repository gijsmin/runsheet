# Claude Validation Matrix

Independent validation of every distinct Codex recommendation against the actual
repository code, as of branch `refactor-plan` (commit `d0ff3c8`). Each row was
checked by reading the cited files and, where relevant, re-running the tooling
(`knip`, `grep`, `wc`).

**Status legend:** `confirmed` · `partially-confirmed` · `incorrect` ·
`duplicate` · `too-vague` · `needs-more-evidence`

**Method note on line numbers / LOC:** Codex's file-size figures are accurate.
They read one higher than `wc -l` (e.g. `event-date-selector.tsx` cited 491 vs
`wc -l` 490) because `wc -l` counts newlines and these files have no trailing
newline — same content, off-by-one counter difference, not an error.

## Tooling baseline re-verified

| Claim | Source | Status | Evidence |
|---|---|---|---|
| `pnpm knip` exits 1: 3 files, 51 exports, 46 types | summary.md:12, dead-code.md:11 | confirmed | Re-ran knip: exit 1, headers `Unused files (3)`, `Unused exports (51)`, `Unused exported types (46)` exactly. |
| 3 unused files are `.codex/hooks/*.mjs` | dead-code.md:92 | confirmed-but-misframed | They are the 3 files, but they are **wired** via `.codex/hooks.json` — see review §Incorrect. Knip flags them only because `knip.json:12` lists `.claude/hooks/*.mjs` as `entry` and omits `.codex/hooks/*.mjs`. |
| Every cited dead symbol exists in knip output | api/auth/database/web/validation .md | confirmed | Spot-checked `statusOrderValue`, `EarlyAccessPayload`, `OAuthSessionResult`, `CUSTOM_FIELD_AUDIT_ACTIVITY_TYPE`, `invalidateEntityFieldVariants`, `AssignItemApprovalIntent`, `CREATE_GUESTLIST`, `ItemScenarioUser` — all present. |
| File sizes (sidebar 577, datepicker 510, etc.) | dashboard/ui/web .md | confirmed | `wc -l` matches minus one (see method note). |

## Security & Auth

| Area | Recommendation | Source doc | Status | Confidence | Notes | Action |
|---|---|---|---|---|---|---|
| Auth/Security | Make CSRF config-driven, then enforce | api.md, auth.md, security.md, testing.md | confirmed (+duplicate ×4) | high | `csrf.ts:6` hard-codes `"report-only"`; dashboard already sends header (`urql-client.ts:56` → `addCsrfHeaderToOperation`). **Refinement:** `buildCsrfPreHandler(mode)` is *already parameterized* (csrf.ts:67) — effort is smaller than "Medium"; the real coupling point is `dashboard/src/lib/csrf.ts:112` which silently swallows bootstrap failures and must change for enforce mode. | Keep; merge the 4 copies into one workstream. |
| Security | Require Pub/Sub push token in production | worker.md, security.md | confirmed (+duplicate) | high | `register-pubsub-routes.ts:26` registers the route with no verifier when `token` is absent; `config/pubsub-push.ts` makes it optional. Verifier itself is constant-time and correct. | Keep. Small, high-value. |
| Security/Infra | Cloud Run API origin protection | security.md, infra.md | confirmed (+duplicate) | high | `terragrunt.hcl:55` `INGRESS_TRAFFIC_ALL` + `allow_unauthenticated=true`; `networking.md:22` documents the `*.run.app` bypass. **Refinement:** the doc frames this as a *deliberately accepted, deferred* risk ("Decided to accept initially", "Tentative"), so it is a product/risk decision, not an oversight. **Couples with the new rate-limit `trustProxy` finding** (see missed-opportunities #1): a naive `trustProxy:true` is spoofable until origin is locked. | Keep; treat origin-protection + trustProxy as one security workstream. |
| Security/CI | Verify Cloud SQL proxy download integrity | security.md, ci-cd.md | confirmed (+duplicate) | high | `deploy.yml:349` `curl … cloud-sql-proxy` + `chmod +x` + run, no checksum. **Refinement:** source is Google's official `storage.googleapis.com/cloud-sql-connectors` bucket over TLS, version-pinned `v2.14.1` — real but **lower** than the implied Medium; a pinned `sha256` is cheap insurance. | Keep at low-medium. |
| Auth | Decide refresh-rotation multi-tab behavior | auth.md | partially-confirmed | high | `refresh.ts:75-91` already (a) treats a rotation miss as UNAUTHENTICATED + cookie clear, (b) **documents** the multi-tab-vs-replay rationale in-code, and (c) logs `auth.refresh_token_rotation_miss` as a security event. The "decision" is effectively made and rationalized; only an external doc line + a lock-in test remain. Lower value than Medium. | Downgrade; add one test, optionally one doc line. |
| Observability | Keep redaction updated for new sensitive fields | observability.md | confirmed (guardrail) | high | `redaction.ts` coverage is broad and correct. This is an ongoing review habit, not an actionable refactor. | Keep as a PR-review checklist item, not a roadmap task. |
| Auth | Keep dashboard token-free | auth.md | confirmed (guardrail) | high | Verified: `urql-client.ts:3` never reads tokens; `storage.ts` limited to workspace slug. No action now. | Keep as guardrail. |

## Performance

| Area | Recommendation | Source doc | Status | Confidence | Notes | Action |
|---|---|---|---|---|---|---|
| API/Perf | Measure GraphQL auth load before changing | api.md, auth.md, performance.md | confirmed (+duplicate ×3) | high | `context.ts:66,74` do two **sequential, dependent** reads (`authSessions.findById` → `users.findById`) only when an access cookie is present. Both are indexed PK lookups — cheap. The "measure first, don't JWT-only" caution is correct, but real-world impact is likely Low. | Keep but de-prioritize; measure only if latency data points here. |
| DB/Perf | Keep index work measurement-driven | database.md, performance.md | confirmed (guardrail) | high | Schema already has targeted indexes. This is a "don't add speculative indexes" guard, not a refactor. | Keep as guardrail. |
| Dashboard/Perf | Profile cache misses before component optimization | performance.md | confirmed (guardrail) | medium | Cache-first is intentional (`urql-client.ts:50`). No action now. | Keep as guardrail. |
| Infra/Perf | Revisit Cloud Run sizing with real load | performance.md | confirmed (defer) | medium | min1/max3/concurrency40 are reasonable; defer. | Defer. |

## Dead code & export trimming

| Area | Recommendation | Source doc | Status | Confidence | Notes | Action |
|---|---|---|---|---|---|---|
| Tooling | Make Knip blocking after cleanup | summary, ci-cd.md, root-tooling.md, dead-code.md | confirmed (+duplicate ×4) | high | `ci.yml` `pnpm knip` + `continue-on-error: true`. **Strengthened:** the `refactor-progress/` tree shows a prior cleanup already reached "knip passed, 0 findings" and then **regressed** to 51/46 via feature work — concrete proof the advisory gate is insufficient. | Keep; high-confidence. |
| Database | Trim repository export surface / `statusOrderValue` | database.md, dead-code.md | confirmed | high | All cited symbols in knip output (`statusOrderValue` at `attendees/query.ts:10`). | Keep. |
| Dashboard | Prune dashboard public barrels / mocks | dashboard.md, dead-code.md | confirmed | high | knip lists inline-edit, attendee lib, items, partners, activity, billing exports + `invalidateEntityFieldVariants` (used internally at invalidation.ts:51,76 → make local, don't export). | Keep. |
| Validation | Trim public validation barrel | validation.md, dead-code.md | confirmed | high | knip lists custom-field/items/event-date schemas + `AssignItemApprovalIntent`. Re-verify against API resolvers + dashboard forms before deleting (shared package). | Keep with importer check. |
| API | Trim API dead exports | api.md | confirmed | high | `CUSTOM_FIELD_AUDIT_ACTIVITY_TYPE`, `OAuthSessionResult`, `CREATE_GUESTLIST`, `ItemScenarioUser` all in knip. | Keep. |
| Web | Remove `EarlyAccessPayload` | web.md | confirmed | high | knip lists it at `EarlyAccessForm.tsx:21`. | Keep (trivial). |
| Root | Remove or rewire unused `.codex/hooks` | dead-code.md, root-tooling.md, summary | **incorrect** | high | Hooks are **active** via `.codex/hooks.json` (PreToolUse/PostToolUse). Removal would break Codex's guardrail parity with `.claude/hooks`. Correct fix: add `.codex/hooks/*.mjs` to `knip.json` `entry`. See review §Incorrect + missed-opportunities #5. | **Reject removal; reframe as knip-config fix.** |

## Maintainability / local splits

| Area | Recommendation | Source doc | Status | Confidence | Notes | Action |
|---|---|---|---|---|---|---|
| Dashboard | Split attendee assigned-items surfaces (when touched) | dashboard.md | confirmed | high | Sizes accurate (490/365/294). "When touched" framing is right. Note `assigned-items.mock.ts` (493 LOC) is **larger** but verified test/story-only — not a production concern. | Keep as opportunistic. |
| Dashboard | Split graphcache updates by domain (when touched) | dashboard.md | confirmed (defer) | medium | Reasonable; don't split early. | Defer. |
| UI | Split DatePicker / keep Sidebar (when touched) | ui.md | confirmed (defer) | high | Both cohesive primitive families; "don't split for size" is correct. | Defer (non-action). |
| UI | Keep domain wrappers out of `packages/ui` | ui.md | confirmed (guardrail) | high | Correct boundary rule. | Keep as guardrail. |
| API | Keep billing webhook dispatch auditable | api.md | too-vague | medium | "Ensure tests cover branches as events change" — no concrete gap identified; aspirational. | Drop or convert to a specific missing-branch test list. |
| Database | Keep raw-tx `db` escape hatch visible | database.md | confirmed (guardrail) | high | No action; monitoring only. | Keep as guardrail. |
| Dashboard/Testing | Promote selected Storybook coverage | dashboard.md, testing.md | confirmed (+duplicate) | medium | Reasonable, incremental. | Keep. |
| Testing | Keep large integration tests focused / clean test `any` when touched | testing.md | confirmed (defer) | medium | Ongoing hygiene; not a discrete task. | Keep as habit. |

## CI / Tooling / Infra / Docs

| Area | Recommendation | Source doc | Status | Confidence | Notes | Action |
|---|---|---|---|---|---|---|
| CI | Restore dashboard GraphQL check in deploy | ci-cd.md, summary | partially-confirmed | high | `deploy-dashboard.yml:59` skips `check:gql` — but it is **intentional with a written rationale**, and `ci.yml` `codegen:check` already fails any PR whose committed `graphql-env.d.ts` is stale. Real residual risk is only a manual deploy from an un-CI'd branch — narrower than the Medium implies. | Downgrade; optionally add a `codegen:check` precondition to the manual-deploy path only. |
| CI/Infra | Extend required-env check beyond dev | ci-cd.md, infra.md, summary | partially-confirmed | high | `check-required-env.mjs` checks dev stacks; **its own header documents** the limitation and names the `production-smoke` boot as the backstop. Real but lower-urgency. | Keep at low-medium. |
| Infra/Docs | Refresh infra status docs | infra.md, documentation.md, summary | confirmed (+duplicate) | high | `infra/README.md:5` says Cloud Run stacks/workflows "pending"; they exist. | Keep. |
| Worker/Docs | Align worker async docs (relay dormant) | worker.md, documentation.md, summary | confirmed (+duplicate) | high | `server.ts` never starts the relay; `relay.ts:73` self-describes as dormant; README.md:7-8 + operating-manual.md:45 still say it runs. `pubsub-migration.md:82` is the correct doc. | Keep. |
| Packages/Docs | Refresh package inventory docs | packages.md, documentation.md | confirmed (+duplicate) | high | **Refinement:** README.md:14-16 also omits `@runsheet/config` (Codex only flagged builder + i18n2). | Keep; add `config` to the fix. |
| Infra | Plan Cloud SQL HA upgrade trigger | infra.md | confirmed (defer) | medium | Doc-only; reasonable. | Defer. |
| Packages | Document runtime dependency placement | packages.md, dependency-review.md | confirmed | high | Correct; relates to the new phantom-dep finding (missed-opportunities #8). | Keep. |
| Packages | Mark future-only pubsub topics clearly | packages.md | confirmed (low) | medium | `DeliveryPolicy.FutureOnly` exists; minor. | Keep low. |
| Worker/Obs | Add push-only recovery runbook + signals | worker.md, observability.md | confirmed (+duplicate) | medium | Reasonable ops-doc work tied to the (correctly deferred) no-poller design. | Keep. |
| Obs/Build | Keep Sentry sourcemap release coupling documented | observability.md | confirmed | medium | Relates to the new **turbo build-cache env** finding (missed-opportunities #6) — the coupling is also a cache-correctness issue, not only a doc one. | Keep; widen scope. |
| Tooling | Review Turbo typecheck dependency cost | root-tooling.md | confirmed (defer, measure-first) | medium | Correct to measure before changing the graph. | Defer. |
| Tooling | Public-asset formatting / source-boundary extensions | root-tooling.md | confirmed (defer) | medium | Both "only if needed" — correct non-actions. | Defer. |
| Docs | Mark historical refactor docs as historical | documentation.md | confirmed | high | **Refinement:** must also cover the root `refactor-progress/` tree, which Codex's audit never mentions (missed-opportunities #4). | Keep; expand scope. |
| Dependencies | Audit ignored API/worker deps vs Docker | dependency-review.md, packages.md | confirmed | high | Correct caution; intersects new phantom-dep finding — resolve them together. | Keep. |
| Dependencies | Consider nonzero `minimumReleaseAge` / keep build allowlist | dependency-review.md, security.md | confirmed | high | `pnpm-workspace.yaml:4` `minimumReleaseAge: 0`. Relates to the new "no security scanning" finding (missed-opportunities #2). | Keep; bundle into supply-chain workstream. |
| Web | Keep marketing form honest until spec | web.md | confirmed (guardrail) | high | `EarlyAccessForm` is intentionally non-persisting. Correct scope control. | Keep as guardrail. |
| Web/Tooling | Review Hero mockup only when visual reqs change | web.md | confirmed (defer) | high | Correct non-action. | Defer. |
| Validation | Avoid DB-enum duplication / keep portable constants shared-only | validation.md | confirmed (guardrail) | high | Correct boundary rules. | Keep as guardrail. |

## Summary of validation outcomes

- **Distinct recommendations reviewed:** ~53 (after collapsing the per-area docs;
  the audit restates the same items across files, so the raw count of titled
  blocks is higher).
- **confirmed:** 38 (incl. guardrail/defer non-actions that are correctly scoped).
- **partially-confirmed:** 4 (dashboard `check:gql`, required-env, refresh
  multi-tab, future-only topics severity).
- **incorrect:** 1 (remove `.codex/hooks`).
- **too-vague:** 1 (keep billing webhook auditable).
- **duplicate clusters:** 8 (CSRF ×4, auth-load ×3, knip-blocking ×4, required-env
  ×3, infra-docs ×3, worker-docs ×3, inventory ×2, origin-protection ×2,
  proxy-checksum ×2).
- **needs-more-evidence:** 0 of Codex's claims — its factual grounding is solid.

Net: Codex is **accurate** but **over-segmented** (heavy cross-file duplication)
and **over-weighted toward guardrails/deferrals** that are correct but not
actionable refactor work. The one outright error is the `.codex/hooks` removal.
