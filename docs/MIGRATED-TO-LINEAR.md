# Planning migrated to Linear

**Date:** 2026-06-18 · **Branch:** `chore/refactor` · **Status:** Linear is now the operational source of truth for the Runsheet roadmap.

This document records the migration of Runsheet's **forward-looking planning corpus** out of the repo and into Linear, and the audit that verified the move is safe. It is the index that maps each repo planning doc to its Linear home.

> **TL;DR** — Linear fully captures the active roadmap (all 28 work packages + the infra/refactor items). The repo planning docs are now **historical / implementation reference**, not the live plan. A short list of small decisions and structural/provenance content must be captured in Linear (mostly by WP-23 / RUN-577) **before** the old planning corpus is hard-deleted in a follow-up PR. Until then, source files are retained with deprecation notices.

---

## Linear source of truth

**Initiative:** [Runsheet Production Readiness](https://linear.app/runsheet/initiative/runsheet-production-readiness-4aeecf7296c4) — `id 3a470d06-05ca-44a3-a692-f50fad2d7eb6`

**Companion document:** [Runsheet shipped foundation baseline](https://linear.app/runsheet/document/runsheet-shipped-foundation-baseline-ecc80da6906d) — records what is already built (the as-built baseline the work packages sit on top of).

**Projects (6):**

| Project | Scope | Roadmap source |
|---|---|---|
| [Production Hardening & Security](https://linear.app/runsheet/project/production-hardening-and-security-76c49b8ed931) | P0/P1 correctness, security, data-integrity gaps | Roadmap Phases 1–2 · WP-01…WP-12 |
| [Core Product-Flow Completion](https://linear.app/runsheet/project/core-product-flow-completion-e16895687918) | Finish incomplete flows + owner-approved "build now" features | Roadmap Phase 3 · WP-13…WP-18 |
| [Check-in & Issuing](https://linear.app/runsheet/project/check-in-and-issuing-488e64a6e46c) | Net-new on-site check-in / item-issuing (spec 0035) | WP-19 (backend) · WP-28 (frontend) |
| [Code Quality & Tech Debt](https://linear.app/runsheet/project/code-quality-and-tech-debt-7044a14bd24c) | Error-code mapping, dead-code/Knip, coverage, outbox de-dup, docs sweep | Roadmap Phase 4 (WP-20…WP-23) + refactor-plan Phases 0–3 |
| [Infrastructure, Deployment & Launch Readiness](https://linear.app/runsheet/project/infrastructure-deployment-and-launch-readiness-ce77ebd24989) | Finish IaC/CI-CD, prd config, security-hardening rollout, supply chain | Infra roadmap + refactor-plan Phase 4 |
| [Future Product Surfaces (Held / Deferred)](https://linear.app/runsheet/project/future-product-surfaces-held-deferred-fa771f2d785b) | Templates (0031), Orders (0032), External Portal (0033), stubbed surfaces — decision/discovery only | Roadmap Phase 5 |

**Issues (35):** `RUN-553`…`RUN-587`. Work packages **WP-01…WP-28** map 1:1 to issues (table below); 7 additional issues carry the refactor-plan / infra-roadmap items that have no WP number.

---

## Coverage report

Method: every repo planning doc was read and compared against the initiative, its 6 projects, the 35 issues, and the baseline document. The master roadmap's own **Appendix A** is a 505-action→WP completeness ledger ("no recommendation was dropped"), which was cross-checked against the issues. Deletion-safety claims and the "already implemented" claims were independently verified against the actual repo (CI config, ADRs, deploy workflow, infra live stacks).

### A. Fully represented in Linear → safe to remove (after the §C items are captured)

| Doc / group | Linear home |
|---|---|
| `docs/specs/validation/0000-implementation-roadmap.md` — WP bodies (scope, ACs, deps, risks, deferred clauses) | WP-01…WP-28 → RUN-553…RUN-587 (near-verbatim per-issue) |
| `docs/specs/validation/0000-overall-validation-summary.md` — "Resolved decisions (2026-06-17)" + "Owner decisions already captured" | Reflected in issue *owner-decision* references + initiative description + baseline doc |
| `docs/specs/validation/*.validation.md` (35 per-spec reports) | Action plans extracted into the roadmap's 505-action ledger → the matching WP (each issue cites its source report) |
| `docs/refactor-plan/summary.md` + `claude-prioritized-roadmap.md` + the per-area files (`api/auth/ci-cd/dashboard/database/dead-code/documentation/infra/observability/packages/root-tooling/security/testing/ui/validation/web.md`) | RUN-573 (error-code/dedup), RUN-574 (dead-code/Knip), RUN-575 (coverage), RUN-576 (outbox de-dup), RUN-577 (docs sweep), RUN-579 (CSRF/origin/trustProxy), RUN-580 (supply chain), RUN-581 (worker token/checksum/runbook), RUN-582 (CSP), RUN-578 (prd config) |
| `docs/refactor-plan/claude-review.md`, `claude-validation-matrix.md`, `claude-missed-opportunities.md`, `phase-0-validation.md`, `phase-4-hardening.md` | Second-pass corrections + 28 net-new findings migrated (notably MO#1 trustProxy→RUN-579, MO#2/8/22 supply chain→RUN-580, the ".codex/hooks removal is incorrect" correction→RUN-574 Phase-0 decision) |

> **Note — much of the refactor-plan is already *implemented* on this branch, not just planned.** Phases 0–3 plus the Phase-4 supply-chain hardening were executed (commits "Phase 2"…"Phase 5"). Verified present in-repo: `docs/adr/0001-i18n-package-direction.md`, `.github/dependabot.yml`, SHA-pinned GitHub Actions, `pnpm audit --audit-level=high` in CI, blocking `knip` (no `continue-on-error`), and the Cloud SQL proxy SHA-256 checksum in `deploy.yml`. The genuinely-deferred items (Cloud Run origin protection, rate-limit `trustProxy`, CSRF enforce-flip, worker push-token, `minimumReleaseAge`, CodeQL, outbox de-dup, error-code maps) are correctly captured in RUN-579/580/581/576/573. **Consequence:** several Linear issues *over-stated* remaining work; this was corrected on 2026-06-18 (see *Linear hygiene applied* below).

### B. Partially represented → keep (or finish the Linear capture) before removing

| Doc / group | Linear home | What is not in Linear |
|---|---|---|
| `docs/specs/0031`, `0032`, `0033` (Templates / Orders / External Portal) | RUN-584 / RUN-585 / RUN-587 (held/deferred **discovery stubs**) | The full data model, mutations, permission keys, portal-token isolation model and merge-gate test suite live **only** in these spec files. The Linear issues are thin and point back here. **Keep until built or formally killed.** |
| `docs/tasks/0025`, `0028`, `0029` task dirs | RUN-567 / RUN-570 / RUN-569 (+ RUN-577) | The granular task decomposition / PR-sequencing / decision-locking blocks for the *unfinished* flows are summarized by the WP issues, not reproduced. Residual planning value while the WP is open. |
| `docs/specs/validation/0000-implementation-roadmap.md` — **structural layer** | Initiative phase→project mapping + per-issue priority | The 5-phase gate model (per-phase goals/risks/validation checklists), the P0×32/P1×50/P2×221/P3×202 distribution + priority rules, the **Appendix A 505-action ledger** (esp. the ~30 explicit *no-action* decisions), the consolidated **test plan**, and the **"documented conflicts"** provenance (what each per-spec report recommended before the owner overrode it). |
| `docs/specs/validation/0000-overall-validation-summary.md` — "Smaller decisions (2026-06-17)" list | RUN-577 (generic "reconcile statuses" line) | ~25 discrete per-spec rulings (e.g. *keep NOT_FOUND on re-remove*; *`deactivateWorkspace.reason` accepted-and-ignored*; *unify avatar limit at 5 MB*) are folded into WP-23 only generically — their intended home is the owning specs. |
| `infra/docs/implementation-roadmap.md` | RUN-578 (Phase 4 prd config), RUN-583 (Phase 5 changesets + Phase 6 Pub/Sub) | The **as-built status** of infra Phases 1–4 + 7 (all shipped) — the doc still says "We are at Phase 0 / Phase 7 in progress". That as-built record belongs in the baseline doc. |
| `infra/docs/open-questions.md` | RUN-583 (#1 image provenance, #8 Pub/Sub timing), RUN-579 (#7 ingress), RUN-578 (#3 worker min) | A forward-looking decision register; #5 internal-auth, #6 api-split, #9 Cloud NAT, #10 deploy-ledger are conditional/deferred with no Linear home (acceptable — this file **stays** as a register). |

### C. Missing requirements / decisions — capture in Linear before deleting the source

These have **no Linear home** today. None is a shipped-feature gap; they are *decisions / deferred-but-named tech-debt* that would be lost if the source docs are deleted as-is.

| # | Item | Source | Severity | Suggested action |
|---|---|---|---|---|
| 1 | The ~30 explicit **"none" (no-action) decisions** in Appendix A — e.g. *keep `canSubmitOrder` stub until 0032*, *keep guestlist-removal preflight as a future-path contract*. WP-21 preserves the forward-seams in **code** but does not **record** the rulings. | `0000-implementation-roadmap.md` Appendix A | Medium | Record each in its owning spec via WP-23 (RUN-577), or as a "deferred decisions" note on RUN-574. |
| 2 | The **"Smaller decisions (2026-06-17)"** list (≈25 discrete per-spec rulings) | `0000-overall-validation-summary.md` L170–187 | Medium | RUN-577 (WP-23) must write these into the owning specs (it already owns spec-status reconciliation) before the summary is retired. |
| 3 | **API/worker phantom-dependency audit** (MO#14) + its 6-step Docker-bundle-safe method | `refactor-plan/phase-3-decisions.md`, `dependency-review.md`, `packages.md` | Low | Open a small Code-Quality issue (or a checklist + method comment on RUN-574/RUN-580). |
| 4 | Named **Phase-5 deferred cleanups** with no issue: MO#21 (TranslationKey casts), MO#24 (pubsub `zod` via `@runsheet/validation`), MO#26 (sidebar-nav `Link` de-dup), MO#27 (verify-email `TokenLandingFlow`), MO#28 (promote Biome warn rules) | `refactor-plan/phase-5-future-work.md`, `claude-missed-opportunities.md` | Low | Fold into RUN-577 as a "deferred tech-debt" note, or one umbrella Low/backlog issue. |
| 5 | **Automated secret-sync CI workflow** (`sync-secrets.yml`, SOPS→Secret Manager) — described as planned-not-implemented | `infra/docs/ci-cd.md` §2, `secrets-sops.md` §3 | Low | Confirm whether prd secret sync stays a manual operator step (current runbook) or is automated; if automated, open an Infra issue. |
| 6 | Roadmap **structural/provenance content** (phase-gate model, 505-action ledger, consolidated test plan, "documented conflicts" road-not-taken) | `0000-implementation-roadmap.md` | Low–Medium | If the audit trail has lasting value, move the phase model + test plan + conflict log into the **initiative description or a Linear document**; otherwise accept the loss (git history retains it). |

### D. Stale docs — removable now (no unique unmigrated content)

| Doc | Why stale |
|---|---|
| `docs/tasks/status-audit.md` | Dated 2026-05-21, covers only specs 0001–0023; **explicitly superseded** by the validation folder + current Linear state (validation README L25/L153, summary L131). WP-23 lists "supersede the stale status-audit.md". |
| `infra/docs/internal-api-and-ssr.md` | Self-described banner: the SSR `web` service + `/internal/.../resolve` endpoint were **never built and are not planned** (superseded by [ADR 0010](adr/0010-separate-marketing-and-dashboard.md)); "retained for historical context only". Its one durable bit (`X-Internal-Token` vs origin-header) is duplicated in `networking.md` §2. **Exception to "all `infra/docs/*` stays"** — this is dead plan, not as-built reference. |
| `docs/refactor-plan/claude-post-implementation-review.md` | A point-in-time pre-push verification snapshot of the implemented phases; its only follow-ups are minor and tied to already-merged work. Lowest-value file of the corpus (git retains the record). |

### E. Developer-reference docs that should stay

These describe the system **as-built** or how to develop/operate it; their value is independent of the roadmap. **Do not migrate, do not delete.**

- **`infra/docs/*` except `implementation-roadmap.md`** — `overview`, `ci-cd`, `cloud-run`, `cloud-run-deploy-runbook`, `cloud-sql`, `cloudflare-pages`, `cost-strategy`, `docker-images`, `environments`, `gcp-projects`, `iam`, `networking`, `observability`, `operations`, `pubsub-worker`, `releases-and-versioning`, `secrets-sops`, `terraform-terragrunt`, `open-questions` (forward-looking register, but it lives here by design). *(Caveat: `internal-api-and-ssr.md` is the one exception — see §D.)*
- **`docs/specs/00NN-*.md` for shipped specs** — historical/as-built baselines. Per the repo precedence rule (`code > domain docs > product docs > specs > tasks`; "specs are historical baselines once shipped") they are reference, not active planning, but they still document non-obvious as-built rationale and acceptance criteria the WP issues only summarize. Retain as reference (with deprecation notices) rather than delete; the *unbuilt* 0031/0032/0033 must be kept regardless (§B).
- **Outside the planning corpus** (untouched by this migration): top-level `README.md`, `docs/dev/*` (operating manual), `docs/domains/*`, `docs/ai/*`, `docs/adr/*`, `.claude/*`.

---

## Doc → Linear mapping (summary)

### Work package → issue (WP-01…WP-28)

| WP | Issue | Project | WP | Issue | Project |
|---|---|---|---|---|---|
| WP-01 outbox durability | RUN-553 | Hardening | WP-15 Settings v2 General | RUN-567 | Core Flow |
| WP-02 email-verify gate | RUN-554 | Hardening | WP-16 create-event targeting | RUN-570 | Core Flow |
| WP-03 reset timing parity | RUN-555 | Hardening | WP-17 notes→remarks | RUN-568 | Core Flow |
| WP-04 attendee-dates backfill | RUN-556 | Hardening | WP-18 assign-default ratify | RUN-569 | Core Flow |
| WP-05 entitlement recompute | RUN-557 | Hardening | WP-19 check-in **backend** | RUN-571 | Check-in |
| WP-06 invoice cursor + webhook | RUN-558 | Hardening | WP-20 error-code mapping | RUN-573 | Code Quality |
| WP-07 activity cursor lossless | RUN-559 | Hardening | WP-21 dead-code + Knip | RUN-574 | Code Quality |
| WP-08 remove signOutOthers | RUN-560 | Hardening | WP-22 coverage uplift | RUN-575 | Code Quality |
| WP-09 authorize-first sweep | RUN-561 | Hardening | WP-23 docs sweep + i18n ADR | RUN-577 | Code Quality |
| WP-10 assigned-item state machine | RUN-562 | Hardening | WP-24 partner orders (held) | RUN-585 | Future |
| WP-11 CSRF enforce prereqs | RUN-563 | Hardening | WP-25 external portal (held) | RUN-587 | Future |
| WP-12 stale invite grants | RUN-564 | Hardening | WP-26 templates (deferred) | RUN-584 | Future |
| WP-13 welcome email | RUN-565 | Core Flow | WP-27 dashboard CSP | RUN-582 | Infra |
| WP-14 notifications copy | RUN-566 | Core Flow | WP-28 check-in **frontend** | RUN-572 | Check-in |

Non-WP issues: **RUN-576** outbox-engine de-dup (refactor-plan Phase 3) · **RUN-578** finalize prd Cloud Run config *(go-live blocker)* · **RUN-579** security-hardening rollout · **RUN-580** supply-chain hardening · **RUN-581** worker push-token + Cloud SQL checksum + recovery runbook · **RUN-583** infra roadmap completion (changesets + Pub/Sub) · **RUN-586** triage stubbed event surfaces.

### Source corpus → disposition

| Repo doc / group | Count | Coverage | Disposition |
|---|---|---|---|
| `docs/specs/validation/0000-implementation-roadmap.md` | 1 | Fully (bodies); partial (structure) | Deprecation notice; remove after §C-1/6 captured |
| `docs/specs/validation/0000-overall-validation-summary.md` | 1 | Fully (decisions); partial (smaller decisions) | Deprecation notice; remove after §C-2 (WP-23) lands |
| `docs/specs/validation/README.md` | 1 | Index | Deprecation notice; remove with the folder |
| `docs/specs/validation/*.validation.md` | 35 | Fully | Removable (analysis snapshots) |
| `docs/specs/00NN-*.md` | 35 | Reference (shipped) / forward-looking (0031–0033) | Keep as reference; **0031/0032/0033 must stay** |
| `docs/tasks/00NN-*/` | 29 | Historical (shipped) / partial (0025/0028/0029) | Keep as reference; remove shipped dirs in follow-up |
| `docs/tasks/status-audit.md` | 1 | Superseded | **Stale — removable now** |
| `docs/refactor-plan/*.md` | 29 | Fully (most) / partial (phase-3, phase-5) | Removable; capture §C-3/4 first |
| `infra/docs/implementation-roadmap.md` | 1 | Partial (open phases) | Deprecation notice; fix stale phase status / move as-built to baseline |
| `infra/docs/internal-api-and-ssr.md` | 1 | Superseded (ADR 0010) | **Stale — removable now** |
| `infra/docs/*` (other 19) | 19 | Reference | **Keep** (developer/operational reference) |

---

## Rules for future planning

1. **Linear is the source of truth for the roadmap.** New work, scope changes, prioritization, sequencing, and status live in the [Runsheet Production Readiness](https://linear.app/runsheet/initiative/runsheet-production-readiness-4aeecf7296c4) initiative (or its successor). Do not start a new planning doc in `docs/` for roadmap work.
2. **Repo docs are implementation / developer reference only.** Specs (`docs/specs/`), domain docs (`docs/domains/`), ADRs (`docs/adr/`), the operating manual (`docs/dev/`), and infra reference (`infra/docs/*`) document *what exists and why*. They are not the live plan. Per the existing precedence rule: **code > domain docs > product docs > glossary > specs > tasks**; shipped specs are historical baselines.
3. **Decisions go in Linear, then into the owning doc.** Record an owner decision on the relevant issue; when it changes the as-built system, reflect it in the owning spec/domain/ADR. Don't leave decisions stranded in a one-off planning file.
4. **ADRs remain in the repo** (`docs/adr/`) for durable architectural decisions — they are reference, not roadmap.
5. **Before deleting any remaining planning doc**, confirm its content is in Linear (this file is the mapping) and that the §C items have been captured.

---

## Is it safe to delete the old planning corpus in a follow-up PR?

**Mostly yes — with a short, ordered checklist first.** Linear's coverage of the *active* roadmap is complete and high-fidelity (all 28 WPs + the infra/refactor items, with owner decisions preserved). The risk is not missing roadmap work; it is losing **small recorded decisions** and **provenance/audit-trail** content that the issues summarize rather than reproduce.

**Safe to delete now (follow-up PR):**
- `docs/tasks/status-audit.md` (superseded)
- `infra/docs/internal-api-and-ssr.md` (dead plan, ADR 0010)
- `docs/specs/validation/*.validation.md` (35 analysis snapshots) and `docs/refactor-plan/claude-*.md` review artifacts — once §C-3/4 are filed.

**Delete only after capturing §C (do not lose):**
- §C-1 (Appendix-A "none" decisions) and §C-2 (the "Smaller decisions" list) → land via **WP-23 / RUN-577** into the owning specs.
- §C-3/4/5 (phantom-dep method, named Phase-5 cleanups, secret-sync decision) → small backlog issues.
- §C-6 (roadmap phase model / test plan / conflict log) → move to the initiative/a Linear doc **or** consciously accept the loss.

**Keep (do not delete):** the unbuilt specs `docs/specs/0031/0032/0033` (their build detail exists only there), all shipped-spec files and task dirs as as-built reference (deprecation-noted), and `infra/docs/*` operational reference.

**Linear hygiene applied (2026-06-18):** the over-stated issues were scoped down to reflect *actual* remaining work, each with an explanatory comment — **RUN-580** (supply-chain: SHA-pins/Dependabot/`pnpm audit`/Docker digests done; only CodeQL + `minimumReleaseAge` remain — candidate to close), **RUN-581** (Cloud SQL checksum + recovery runbook done; only the prod worker push-token remains), **RUN-577** (i18n ADR done), **RUN-574** (Knip already blocking + the four Phase-0 decisions resolved, incl. `@runsheet/events` relay removed). The baseline document was corrected from 36 to **35 specs** (0003 retired). The §C capture-first items are tracked in **[RUN-588](https://linear.app/runsheet/issue/RUN-588/planning-migration-hygiene-capture-before-cleanup-doc-deletion-gate)** as the gate before any destructive cleanup.

> Net: a follow-up deletion PR is safe for the stale + analysis-snapshot files immediately, and for the rest once the §C capture lands — keeping the unbuilt specs and the `infra/docs/*` reference set in place.
