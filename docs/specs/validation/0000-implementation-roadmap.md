# Implementation Roadmap from Spec Validation

> **📍 Migrated to Linear — historical reference (2026-06-18).** The active roadmap now lives in the **[Runsheet Production Readiness](https://linear.app/runsheet/initiative/runsheet-production-readiness-4aeecf7296c4)** initiative (WP-01…WP-28 → issues RUN-553…RUN-587); this file is retained as historical reference and is no longer the source of truth. See [docs/MIGRATED-TO-LINEAR.md](../../MIGRATED-TO-LINEAR.md) for the doc→Linear mapping. A few structural pieces (the 505-action "no-action" ledger, the documented-conflict provenance) are not yet in Linear — see that file's §C before deleting.

> Generated 2026-06-17 from the validation pass in `docs/specs/validation/`. This
> roadmap converts the validation output into a tracked, ordered execution plan.
> It is **planning only** — no implementation code is changed by this document.
>
> **Authority:** All product/architecture decisions are owned by
> [`0000-overall-validation-summary.md`](0000-overall-validation-summary.md)
> ("Resolved decisions (2026-06-17, owner)" and "Owner decisions already
> captured"). Where a per-spec validation report recommended something that the
> resolved decisions override, this roadmap **follows the decision** and records
> the conflict in [Notes](#notes). Resolved questions are **not reopened**.

---

## Source documents reviewed

- [`0000-overall-validation-summary.md`](0000-overall-validation-summary.md) — cross-cutting synthesis + canonical decisions log (the decision baseline).
- [`README.md`](README.md) — index, master spec table, dependency graph, source-of-truth precedence.
- All 35 per-spec validation reports:
  - **Foundation / cross-cutting:** 0001, 0010, 0012, 0021
  - **Workspace / account / auth:** 0002, 0005, 0006, 0007, 0008, 0009, 0011, 0013, 0014, 0015, 0016, 0017, 0018, 0019, 0023
  - **Billing / plans:** 0020, 0022
  - **Event foundation:** 0024, 0025, 0028, 0031
  - **Guestlists / fields / items / attendees / check-in:** 0026, 0027, 0029, 0034, 0035, 0036
  - **Files / partners / orders / portal:** 0004, 0030, 0032, 0033

> Spec **0003 is retired** (no file). 505 distinct recommended actions were
> extracted across the 35 reports, de-duplicated, and grouped into the work
> packages below.

### Source-of-truth precedence (carried from the README)

> **Code > domain docs > product docs > glossary > specs > tasks.** Specs are
> historical baselines once shipped.

Consequence: most spec/code "differences" are **the spec lagging coherent code**
and resolve as *update the spec*, not *fix the code*. Genuine bugs, missing
authorization, transactional gaps, and contract drift are still defects to fix.

---

## Decision baseline

These resolved owner decisions (2026-06-17) drive the sequencing below and are
preserved exactly. **Do not reinterpret or reopen them.**

**Build now (in scope this roadmap):**
- **0035 Check-in / Issuing — build the BACKEND now** (tables, the six mutations, permissions, activity, one-active-check-in guard); flip the negative-guarantee tests in lockstep. **Frontend after 0034.**
- **0025 v2 Settings → General redesign — build it** (v2 card layout, remove the v1 Status block, inline archived `AlertMessage`, extract reusable `EventBasics*` for 0028 reuse). **Event lifecycle actions stay in the Settings danger zone** (update the spec to match; no shell-header menu).
- **0028 create-event** — add the per-item guestlist-targeting control (backend already supports it).
- **0034 Remarks** — rename `notes` → `remarks` **end-to-end in the dashboard, including view-model identifiers and the URL segment** (full consistency); ship the same-day timestamp.
- **0010 welcome email = required** (implement; keep the template). **0017 email verification = required at sign-in** (login gating must be added). **0011 timing parity = fix now** (dummy-argon2).
- **0020 / 0022 — no MVP exclusions:** outbox durability sweep, signed/encrypted invoice cursor, **all** `over_limit` recompute paths, attendee counting, and the AC15 structured logs are all must-fix.
- **General rule:** unimplemented spec requirements are **must-fix, not MVP cuts** — except genuine cross-spec dependencies (order linkage = 0032; `publishEvent` = event-mode).

**Product / model decisions:**
- **Item-assign default is permission-aware:** **approved** when the assigner holds `item.approve`, otherwise **pending**. (Reconciles 0029's "approved" with the shipped review-first lifecycle.) Update 0029/0032 + the `assignItem` resolver.
- **Strict assigned-item state machine + allocation guard:** `pending→approved/declined`, `approved→revoked`, `revoked→pending`; block over-approval. Fixes 0032 CQ-1.
- **Keep the consolidated `item.approve` key** (no split for MVP). **Event Guestlist Manager keeps `item.approve`.**
- **Partner model (0030):** keep the broad partner role matrix; single-primary = **at most one, zero allowed, no auto-promote**.
- **Files (0004):** keep the **stricter event-image gate** (`event.update` + `event.settings.manage`); the **uploader can always delete their own pending/failed file** (reorder authz; allow deleting uploaded event-images even when the event is archived).
- **0036 date removal blocks on ACTIVE items only** (exclude revoked/declined). **Ship the backfill as a new `0007` migration** (idempotent; do not edit the journaled `0006`).
- **0009 avatar limit unified at 5 MB** (raise the client to match the backend).

**Held / deferred (documented, NOT scheduled now):**
- **0031 Event Templates — DEFERRED.** The `briefing_template_id` slot stays an **inert forward-seam**; do not build.
- **0032 order layer + 0033 portal — HELD.** The assigned-item review lifecycle is the only landed piece. When built, the **external portal lives in a new `apps/external` app** (also briefings + future public forms), over **dedicated public REST endpoints on `apps/api`** (token-scoped, isolated from the authenticated GraphQL surface).
- **CSP:** a **dedicated dashboard-CSP follow-up task** owns enabling production CSP (absorbs the 0018 + 0020 AC15 deferrals).

**Auth / session cleanups:**
- Remove the **no-op `signOutOtherSessions` toggle** end-to-end (0011/0012); keep the always-revoke behavior.
- **0021** `/email/unsubscribe` = exempt via signed token; report-only CSRF failures → **info-level metric**; keep privacy-safe log fields. (The enforce flip itself remains a separate, deferred step.)
- **0019** wire billing/email_change copy in the Notifications tab (billing prefs are user-facing).
- **0018** keep the generic `/oauth-error` landing; verified Google email → `email_verified_at`.

---

## Priority overview

Priorities follow the rules in the task brief (P0 security/auth/token/CSRF/data-corruption/billing-correctness/public-access/state-machine; P1 incomplete-or-inconsistent core flows; P2 maintainability/lower-risk tests; P3 cosmetic/docs). Distribution across the 505 extracted actions: **P0 ×32, P1 ×50, P2 ×221, P3 ×202.**

### P0 — Must fix before production

| # | Item | Spec(s) | WP |
|---|---|---|---|
| 1 | Outbox durability backstop (reconciliation sweep + alerting); no auto-retry today strands committed security-email and Stripe-cancel rows | 0010, 0020 | WP-01 |
| 2 | Enforce email verification at sign-in (`login.ts` + OAuth + invitation paths); add resend affordance; fix false `EmailField` docstring | 0017 | WP-02 |
| 3 | Password-reset timing parity (dummy-argon2 on the unknown-account path) — closes the enumeration side-channel | 0011 | WP-03 |
| 4 | Ship the `attendee_dates` backfill as a new `0007` migration (the journaled `0006` is an empty no-op) | 0036 | WP-04 |
| 5 | Recompute `over_limit` on **all** plan-key paths (created/checkout webhooks + in-app upgrade); wire attendee counting | 0022, 0020 | WP-05 |
| 6 | HMAC-sign/encrypt the invoice cursor + node id (raw `in_…` Stripe IDs currently recoverable) | 0020 | WP-06 |
| 7 | Authorize-first ordering: 3 event-date mutations, `reorderGuestlists`, `deleteFile` event-image branch (existence/archived info-leak) | 0025, 0026, 0004 | WP-09 |
| 8 | Strict assigned-item state machine + allocation guard (any-to-any transitions today) | 0032 (landed lifecycle) | WP-10 |
| 9 | CSRF enforce-flip prerequisites: exempt `/email/unsubscribe`, dashboard `CSRF_VALIDATION_FAILED` handling, thread the test harness | 0021 | WP-11 |
| 10 | Remove the no-op `signOutOtherSessions` toggle (UI presents a false security choice) | 0011, 0012 | WP-08 |

### P1 — Should fix soon

| # | Item | Spec(s) | WP |
|---|---|---|---|
| 1 | Activity-feed keyset cursor losslessness (µs-truncation silently drops audit rows) | 0013 | WP-07 |
| 2 | Out-of-order subscription-event guard (stale plan/status writes; self-healing hardening) | 0020 | WP-06 |
| 3 | Emit AC15 structured logs (`limit_rejected` / `over_limit_entered` / `over_limit_cleared`) | 0022 | WP-05 |
| 4 | Welcome email (`createWorkspace` → `system.workspace_ready.v1` for the first workspace) | 0010 | WP-13 |
| 5 | Wire billing + email_change copy into the Notifications tab (raw type strings render today) | 0019 | WP-14 |
| 6 | Build the v2 Settings → General redesign + extract reusable `EventBasics*` primitives | 0025 | WP-15 |
| 7 | Add the per-item guestlist-targeting control to create-event | 0028 | WP-16 |
| 8 | Wire `formatRemarkTimestamp` (same-day "Today · HH:mm") + finish the `notes→remarks` rename | 0034 | WP-17 |
| 9 | Ratify the permission-aware item-assign default + lock it with a test | 0029, 0032 | WP-18 |
| 10 | Build the 0035 check-in / item-issuing **backend** (tables, mutations, perms, activity, one-active-check-in guard) | 0035 | WP-19 |
| 11 | Exclude revoked/declined items from the date-removal conflict check | 0036 | WP-04 |
| 12 | Filter stale grants out of the invitation drawer resend payload | 0008 | WP-12 |

### P2 — Important cleanup

- **Error-code mapping refactor** — replace backend message-string matching with stable `ApiError details.code` (0006, 0007, 0009, 0023); map `restoreRole`/email-confirm unique violations to `CONFLICT` (0001, 0007, 0023). → **WP-20**
- **Dead-code sweep** — orphaned relay decision (0010), dead worker flags / collapse config (0010, 0011), Coming-soon scaffolding + i18n prune (0009), dead helpers/functions (0002, 0004, 0005, 0008, 0014, 0019, 0024, 0026, 0028), `canSubmitOrder` stub (0033). → **WP-21**
- **Resolver-level integration + permission-matrix test uplift** to the task-plan bar (0026, 0025, 0011, 0018, 0004, 0036, 0001, 0002, 0013, 0029, 0010). → **WP-22**
- **Lower-risk correctness/abstraction fixes** — `update-role` `isNull(deletedAt)` guard (0007); advisory lock before recompute in count-decreasing event/guestlist mutations (0022); idempotent assigned-item activity (0032); duplication consolidations (slug helpers, reorder flows, comparator extraction). → folded into WP-09/WP-05/WP-10/WP-20.

### P3 — Nice to have

- **Docs sweep + spec status promotion** — stale `apps/api/src/db/...` paths (0001, 0012, 0016, 0017, 0018, 0019); squashed-migration notes (0004, 0015, 0016, 0017, 0018, 0024); cross-spec pull-forward cross-refs; promote 0024 → approved and reconcile 0025/0028/0029/0030/0036 statuses. → **WP-23**
- Cosmetic / a11y / JSDoc polish: trim confirm matcher (0015), `aria-describedby` gating (0016), website error message (0030), coarse OAuth failure-reason mapping (0018), JSDoc fixes (0029, 0036), optional catalog-drift logging (0001). → folded into WP-20/WP-21/WP-23.

---

## Recommended implementation sequence

Five phases. Phases 1–2 retire production risk and unblock the CSRF enforce flip;
Phase 3 finishes incomplete core flows and the approved-now backend; Phase 4 is
maintainability; Phase 5 documents held/deferred roadmap. Within a phase, work
packages are largely independent and can run in parallel lanes.

### Phase 1 — Production-safety hardening (P0 durability / auth / billing / data)

- **Goal:** Close the highest runtime, security, and data-integrity gaps so the shipped surface is production-safe.
- **Work packages:** WP-01 (outbox durability), WP-02 (verification enforcement), WP-03 (reset timing parity), WP-04 (0036 backfill + active-only date removal), WP-05 (entitlement recompute + usage + AC15 logs), WP-06 (invoice cursor opacity + webhook hardening), WP-07 (activity cursor losslessness), WP-08 (remove `signOutOtherSessions`).
- **Specs affected:** 0010, 0020, 0022, 0017, 0011, 0012, 0036, 0013.
- **Files/areas:** `apps/api/src/modules/email/outbox/*`, `apps/worker/src/*` (relay/billing handlers), `apps/api/src/auth/mutations/{login,request-password-reset,reset-password,change-password}.ts`, `apps/api/src/modules/billing/**`, `packages/billing/src/over-limit/*`, `packages/database/migrations/` (new `0007`), `packages/database/src/repositories/{activity-log,attendee-dates,billing-action-outbox}*`, `apps/dashboard` account password/email surfaces.
- **Dependencies:** WP-01 should land before/with WP-13 (welcome-email enqueue rides the durability publish path). Otherwise independent.
- **Risks:** Migration safety (WP-04 must be idempotent and not edit the journaled `0006`); recompute placed in the wrong transaction; outbox sweep double-publishing (must be idempotent at the consumer); behavior-pinning tests that currently codify the buggy behavior (0036 conflict-check test, 0029 default test) must flip in lockstep.
- **Expected tests:** publish-failure-leaves-recoverable-row (both outboxes); unknown-account performs dummy-argon2; `0007` backfill (show-days-preferred / no-show-day fallback / idempotency / incl. soft-deleted); over_limit-clears-on-upgrade (webhook + in-app); attendee recompute; invoice-cursor-non-decodable; out-of-order webhook (B-then-A); sub-millisecond activity pagination.
- **Validation checks:** `pnpm typecheck`, `lint`, `source-boundaries`; unit (api/dashboard/worker); `apps/api` + `packages/database` integration; manual QA of upgrade → banner clears, password-reset latency parity, unverified-user sign-in blocked, email/billing outbox recovery.

### Phase 2 — Authorization & state-machine integrity (P0/P1)

- **Goal:** Eliminate authorize-after-editability info-disclosure leaks, make the assigned-item lifecycle strict, finish invitation grant hygiene, and unblock the CSRF enforce flip.
- **Work packages:** WP-09 (authorize-first sweep), WP-10 (assigned-item state machine + idempotency), WP-11 (CSRF enforce prerequisites), WP-12 (invitation grant staleness).
- **Specs affected:** 0025, 0026, 0004, 0013, 0032, 0021, 0008.
- **Files/areas:** event-date / guestlist / file mutations (`requireEventPermission` before `assertEventEditable`/existence), `apps/api/src/modules/attendees/helpers/assigned-item-status.ts` + the approve/decline/revoke/restore mutations, `apps/api/src/app/security/csrf.ts` + `build-app.ts` + `apps/dashboard/src/lib/urql-client.ts`, invitation drawer payload builders.
- **Dependencies:** Builds on the Phase 1 stabilized billing/recompute paths only loosely. WP-10 must update the existing test that codifies the loose any-to-any transitions.
- **Risks:** The CSRF enforce flip itself is **out of scope here** — this WP only removes the blockers; flipping `CSRF_MODE` to enforce is a separate PR gated on the monitoring window and the dashboard-CSP task. State-machine guard must not break the already-landed approve/decline/revoke happy paths.
- **Expected tests:** unauthorized-caller → FORBIDDEN (not INVALID_INPUT) on the 3 date mutations + `reorderGuestlists`; `deleteFile` of an archived-event image by the uploader succeeds; source-status-guard rejects illegal jumps; no-op transition writes no activity; `/email/unsubscribe` succeeds under the CSRF preHandler; urql parses the 403 envelope; drawer-edit-with-stale-grant resend succeeds.
- **Validation checks:** standard suite + dashboard manual QA of invite drawer edits and CSRF 403 retry.

### Phase 3 — Core product-flow completion + approved-now builds (P1)

- **Goal:** Finish core flows that are materially incomplete vs the specs, and build the features the owner approved building now.
- **Work packages:** WP-13 (0010 email completion / welcome email), WP-14 (Notifications copy), WP-15 (v2 Settings General + `EventBasics*`), WP-16 (create-event guestlist targeting), WP-17 (remarks rename + timestamp), WP-18 (ratify permission-aware assign default), WP-19 (0035 check-in backend).
- **Specs affected:** 0010, 0019, 0025, 0028, 0034, 0029, 0032, 0035.
- **Files/areas:** `apps/api/src/modules/workspaces/mutations/create-workspace.ts` + memberships repo, `apps/dashboard` notifications/events/attendees surfaces, `packages/database/src/schema/check-ins.ts` (+ enums, issuing columns) + repos + `apps/api/src/modules/attendees/mutations/*` + activity/permission constants + GraphQL SDL + codegen.
- **Dependencies:** **WP-15 before WP-16** (0028 reuses the `EventBasics*` primitives 0025 extracts). **WP-13 after WP-01** (welcome-email enqueue uses the durable publish path). **WP-19 frontend is deferred until 0034 (WP-17) ships** — backend only here. WP-18 updates the same `assignItem` surface; sequence before/independently of WP-19.
- **Risks:** 0035 is a large vertical slice; the negative-guarantee tests (`attendees-schema.integration.test.ts:55-98`, `types.test.ts:80-92`) actively assert absence and will fail CI unless flipped in the same change. Migration collision risk: confirm no other in-flight spec adds `check_ins`/issuing columns (`order_id`/`download_file_id` stay 0032/Briefing-owned).
- **Expected tests:** welcome-email enqueue + `existsAnyByUser`; Notifications copy renders localized for billing/email_change families; `updateEvent` description/location persist/clear/max-length/activity-delta + dual-key permission matrix; item-row applies-to/guestlist-targeting helper unit test + exact `item_guestlists` subset writes; remark timestamp rendered behavior (with timezone); assign default both branches (with/without `item.approve`); the full 0035 backend test plan (one-active-check-in CONFLICT, undo+re-checkin, rejection of pending/declined/soft-deleted, same-event date boundary, grouped-issue skip-counts, undo-issue clears `issued_*`, isolation, archived rejection, activity + denylist, per-mutation permission).
- **Validation checks:** standard suite + codegen (`pnpm codegen` / `pnpm db:generate`) for the 0035 SDL + migration; dashboard manual QA of Settings General v2, create-event item targeting, remark cards.

### Phase 4 — Quality, maintainability, and coverage (P2/P3)

- **Goal:** Pay down the recurring code-quality patterns and bring lower-risk test coverage to the task-plan bar.
- **Work packages:** WP-20 (error-code mapping refactor + small correctness/abstraction fixes), WP-21 (dead-code cleanup sweep), WP-22 (test-coverage uplift), WP-23 (docs sweep + spec status promotion).
- **Specs affected:** broad — 0001, 0002, 0004, 0005, 0006, 0007, 0008, 0009, 0010, 0011, 0012, 0013, 0014, 0015, 0016, 0018, 0019, 0023, 0024, 0026, 0027, 0028, 0029, 0030, 0033, 0034, 0036.
- **Files/areas:** dashboard error mappers, i18n key files, repos with dead methods, spec markdown files + `docs/domains/*`.
- **Dependencies:** Best done after Phases 1–3 so cleanup doesn't churn against active feature work; several dead-code items are *resolved by* earlier WPs (e.g. `signOutOtherSessions` by WP-08, orphaned `requestEmailVerification` by WP-02, `formatRemarkTimestamp` by WP-17, `canSubmitOrder` stays until 0032 builds).
- **Risks:** Low — behavior-preserving. Avoid removing forward-seam code the held/deferred specs depend on (`briefing_template_id`, order/portal enum seams, `canSubmitOrder`).
- **Expected tests:** error-mapper unit tests keyed on `details.code`; the resolver-level integration + permission-matrix suites listed in the [Test plan](#test-plan).
- **Validation checks:** standard suite + `pnpm ai:check` (agent/codex parity) if any `.claude/agents` docs are touched.

### Phase 5 — Held / deferred roadmap (documented; not scheduled now)

- **Goal:** Record the held/deferred features and their build-order so they are not lost, without building them.
- **Work packages:** WP-24 (0032 partner orders — HELD), WP-25 (0033 external portal + `apps/external` — HELD/blocked), WP-26 (0031 templates — DEFERRED), WP-27 (dedicated dashboard-CSP task), WP-28 (0035 check-in **frontend**, after 0034).
- **Specs affected:** 0031, 0032, 0033, 0035 (frontend), plus the CSP follow-up.
- **Dependencies:** WP-25 is hard-blocked by WP-24; WP-28 is blocked by WP-17 (0034). WP-26/WP-27 stand alone.
- **Risks:** When unblocked, the external portal is the highest-care surface — its isolation suite must be a merge gate.
- **Expected tests / validation:** deferred until scheduled (captured per-WP so the test plan is ready).

---

## Work packages

> Status legend: **Not started** for all. "Estimated scope" is Small / Medium / Large.

### WP-01: Outbox durability backstop (email + billing)

- **Priority:** P0
- **Status:** Not started
- **Source specs:** 0010, 0020
- **Source validation reports:** `0010-…validation.md` (SEC1, CQ1), `0020-…validation.md` (DIFF-1/SEC-5)
- **Resolved decision references:** "0020/0022 — no MVP exclusions: outbox durability sweep is must-fix"; the spec's AC38 draining guarantee must hold (an alert alone is insufficient).
- **Problem:** Both outboxes are push-only. `publishEmailSendRequested` / `publishBillingActionRequested` fire a best-effort post-commit Pub/Sub trigger and **swallow** publish failures (log `manualRecoveryRequired`), with **no poller fallback**. A swallowed publish (or a crash between commit and publish) strands a committed `email_outbox` / `billing_action_outbox` row that is never delivered. For security emails (invitation today; reset/verify) a successful mutation can yield a silently undelivered email; for workspace deactivation, a missed billing cancel means Stripe **keeps charging** until manual recovery. The domain-event relay (~500 LOC + a live `domain_events` table) was built but is dormant (zero producers/consumers).
- **Required changes:**
  - Add an automatic backstop: a low-frequency reconciliation sweep that re-publishes/re-dispatches stale `queued`/`failed` outbox rows (idempotent at the consumer), for **both** `email_outbox` and `billing_action_outbox`. Either activate the dormant relay/poller or add a dedicated sweeper — and **decide the relay's fate** (activate or delete) so the dead subsystem doesn't linger.
  - Wire production alerting on `manualRecoveryRequired=true` and on `oldestQueuedAgeMs` (already exposed on the health endpoint).
- **Likely files/areas:** `apps/api/src/modules/email/outbox/publish-email-send-requested.ts`, `apps/api/src/modules/billing/helpers/publish-billing-action-requested.ts`, `apps/worker/src/server.ts`, `apps/worker/src/events/relay.ts`, `apps/worker/src/billing/start.ts`, `apps/worker/src/handlers/billing-action-requested.ts`, `packages/database` outbox schema + repos.
- **Tests required:** publish-failure-after-commit leaves the row recoverable and the sweep picks it up (email + billing); sweep is idempotent / no double-delivery; alert fires on stuck-queued age.
- **Acceptance criteria:** a swallowed publish never permanently strands a committed outbox row; AC38 draining guarantee restored; relay decision recorded.
- **Risks:** double-publishing if the consumer isn't idempotent; sweep frequency vs latency. **Estimated scope:** Large. **Can be done independently:** Yes. **Blocks:** WP-13 (welcome email rides this path). **Blocked by:** —

### WP-02: Enforce email verification at sign-in (0017)

- **Priority:** P0
- **Status:** Not started
- **Source specs:** 0017
- **Source validation reports:** `0017-…validation.md` (DIFF-1, CQ-1, CQ-2)
- **Resolved decision references:** "0017 email verification = required at sign-in (login gating must be added)"; the orphaned `requestEmailVerification` mutation should be re-wired into the resend path.
- **Problem:** Owner-confirmed policy is that a verified email is required to sign in, but `login.ts` has **no `emailVerifiedAt` gate**; register/existing users start `NULL`, so unverified users sign in fully. The resend UI was removed (the `requestEmailVerification` mutation is now orphaned), and `EmailField`'s docstring falsely asserts the invariant already holds.
- **Required changes:**
  - Gate `login.ts` and the OAuth + invitation sign-in paths to reject/bounce unverified users (choose hard-block vs bounce-to-verify during implementation; both satisfy "required").
  - Add an unverified-state resend affordance (post-register / pre-dashboard verify screen) wired to the still-live `requestEmailVerification` mutation.
  - Correct the `EmailField` docstring; update spec 0017 §Non-Goals/AC6/AC11 to reflect that verification IS required.
- **Likely files/areas:** `apps/api/src/auth/mutations/login.ts`, OAuth + invitation sign-in paths, `apps/api/src/auth/mutations/request-email-verification.ts`, `apps/dashboard` auth/verify screens, `apps/dashboard/src/modules/account/components/email-field.tsx`.
- **Tests required:** unverified user blocked/bounced at login (password + OAuth + invitation); resend enqueues and rate-limits (per-user 5/hr, per-IP 20/hr resolver-level); enqueue-failure rollback leaves no active token.
- **Acceptance criteria:** unverified users cannot reach the dashboard; a resend path exists; the docstring is true (or accurate).
- **Risks:** onboarding-flow UX choice; coordinate with 0018 (verified Google email → `email_verified_at` already aligns). **Estimated scope:** Medium. **Independently:** Yes. **Blocks:** —. **Blocked by:** —

### WP-03: Password-reset timing parity (0011)

- **Priority:** P0
- **Status:** Not started
- **Source specs:** 0011
- **Source validation reports:** `0011-…validation.md` (SEC-1)
- **Resolved decision references:** "0011 timing parity = fix now (dummy-argon2)".
- **Problem:** `requestPasswordReset` is enumeration-safe in response shape but **not in timing**: unknown emails return after one indexed SELECT, known emails run argon2id-class work + a tx + email render — a measurable latency delta that defeats the spec-mandated enumeration defense (L226).
- **Required changes:** add comparable/minimum-latency work on the unknown-account path, mirroring login's existing dummy-argon2 verify pattern; keep rate-limiting as defense-in-depth; update spec L226 to document the parity.
- **Likely files/areas:** `apps/api/.../auth/mutations/request-password-reset.ts`, spec `0011`.
- **Tests required:** assert the unknown-account path performs the dummy argon2 hash.
- **Acceptance criteria:** known vs unknown latency is comparable; test pins the dummy-hash branch.
- **Risks:** none significant. **Estimated scope:** Small. **Independently:** Yes. **Blocks:** —. **Blocked by:** —

### WP-04: Attendee-dates backfill (`0007` migration) + active-only date removal (0036)

- **Priority:** P0 (backfill) / P1 (conflict-check fix)
- **Status:** Not started
- **Source specs:** 0036
- **Source validation reports:** `0036-…validation.md` (CQ-1/DIFF-3/SEC-1 backfill; CQ-2 conflict check; DIFF-2/CQ-3 sort)
- **Resolved decision references:** "Ship the 0036 backfill as a new `0007` migration (idempotent; do not edit the journaled `0006`)"; "0036 date removal blocks on ACTIVE items only (exclude revoked/declined)".
- **Problem:** `0006_backfill_attendee_dates.sql` is an **empty no-op** that is journaled as applied — legacy multi-date attendees retain no `attendee_dates`, degrading date-scoped assignment/reporting. Separately, `assertNoAssignedItemsOnRemovedDates` blocks date removal on **any** non-soft-deleted assigned-item row (including revoked/declined), contradicting the spec's "active" wording and its own docstring.
- **Required changes:**
  - Add a new idempotent migration `0007` (do **not** edit `0006`): link each existing attendee to their event's show days, fall back to ALL event dates when no show day, `ON CONFLICT DO NOTHING`, and **include soft-deleted attendees** (no `deleted_at` filter).
  - Filter the date-removal conflict check to active statuses only (exclude `revoked`/`declined`); align the docstring at `update-attendee.ts:201`.
  - Sort the `dates_updated` activity "from" list with the canonical `(startsAt,name,id)` comparator (matches "to"); extract a single `compareEventDates`.
- **Likely files/areas:** `packages/database/migrations/0007_*.sql` + `meta/_journal.json`, `packages/database/seed-data/app/attendee-dates.ts`, `apps/api/src/modules/attendees/mutations/update-attendee.ts`, `packages/database/src/repositories/assigned-items.repo.ts`, `apps/api/src/modules/attendees/enums/attendees.ts`.
- **Tests required:** backfill (show-days-preferred / no-show-day fallback / idempotency / incl. soft-deleted); removing a date succeeds when only revoked/soft-deleted assignments pin it; `dates_updated` metadata `{from,to}` sorted.
- **Acceptance criteria:** legacy attendees have a non-empty date set; date removal blocks only on active items.
- **Risks:** migration must be idempotent and safe on large tables; do not re-edit the journaled `0006`. **Estimated scope:** Medium. **Independently:** Yes. **Blocks:** —. **Blocked by:** —

### WP-05: Entitlement recompute + usage completeness + AC15 logs (0022 / 0020)

- **Priority:** P0 (recompute paths, attendee counting) / P1 (structured logs)
- **Status:** Not started
- **Source specs:** 0022, 0020
- **Source validation reports:** `0022-…validation.md` (DIFF-1/CQ-1, CQ-5, CQ-2/DIFF-2, CQ-3/DIFF-3/AC15, CQ-4/SEC-2)
- **Resolved decision references:** "all `over_limit` recompute paths are must-fix"; "attendee counting is in scope (must-fix)"; "AC15 structured logs are must-fix". (See [Notes](#notes) — overrides the report's lower tiering of in-app recompute and attendee counting.)
- **Problem:** `customer-subscription-created.ts` and `checkout-session-completed.ts` set `plan_key` but never call `recomputeOverLimit` (the typical first upgrade keeps `over_limit=true` until `subscription.updated` or the hourly job). The in-app immediate change has the same gap. `largestEventAttendees` is hardcoded `0` and `createAttendee` has no count/recompute, so a Free workspace can accumulate unlimited attendees with no signal and usage under-reports. The AC15 structured logs (`limit_rejected`, `over_limit_entered`, `over_limit_cleared`) are entirely absent, and `recompute` does a blind `setOverLimit` with no prev→next diff.
- **Required changes:**
  - Call `recomputeOverLimit` (in-tx) after `syncSubscription` in the created + checkout webhooks and in the in-app immediate change-plan branch.
  - Wire `repos.attendees` count into `limit-usage-read-model.ts` (drop the hardcoded `0`) and call `recomputeOverLimit` at the end of attendee create/delete/restore.
  - Make `recomputeOverLimit` read the prior flag and diff prior vs new to emit `over_limit_entered` / `over_limit_cleared`; log `billing.limit_rejected` at the assert site. (P2 follow-on: move recompute off the webhook tx onto the reconciler/worker — see [Notes](#notes); acquire the workspace advisory lock before recompute in count-decreasing event/guestlist mutations.)
- **Likely files/areas:** `apps/api/src/modules/billing/.../customer-subscription-created.ts`, `.../checkout-session-completed.ts`, `.../change-plan/persist-change.ts`, `packages/billing/src/over-limit/{limit-usage-read-model,recompute}.ts`, `apps/api/src/modules/billing/entitlements/{usage,errors,index}.ts`, attendee create/delete/restore mutations.
- **Tests required:** over_limit-clears-on-upgrade (webhook + in-app); attendee over_limit recompute on create/delete/restore; guestlist `PLAN_LIMIT_EXCEEDED` enforcement; AC15 structured-log assertions; recompute driven by real counts (not stubbed to 0).
- **Acceptance criteria:** the over-limit banner clears on every upgrade path; attendee usage is real; the three structured events are emitted with correct transitions.
- **Risks:** recompute inside the webhook tx (perf) — fix is P2; tests must use real counts, not fake repos. **Estimated scope:** Large. **Independently:** Yes (attendee-counting touches the attendees module). **Blocks:** —. **Blocked by:** —
- **Deferred sub-clause:** wiring `canPublishEvent` into `publishEvent` (AC5 publish-block) is a **genuine cross-spec dependency** (no `publishEvent` mutation yet / event-mode) — defer per the general rule.

### WP-06: Invoice cursor opacity + billing webhook hardening (0020)

- **Priority:** P0 (cursor) / P1 (out-of-order guard)
- **Status:** Not started
- **Source specs:** 0020
- **Source validation reports:** `0020-…validation.md` (CQ-1/SEC-1 cursor; CQ-2 out-of-order)
- **Resolved decision references:** "signed/encrypted invoice cursor is must-fix … enforce opacity; do not relax the spec." (See [Notes](#notes) — overrides the report's "amend spec to obfuscated" alternative.)
- **Problem:** `invoice-cursor.ts` does `base64url(JSON.stringify({k, i: stripeInvoiceId}))` with no HMAC/encryption — the raw `in_…` Stripe id is recoverable from the cursor and `Invoice.id`, violating the spec's "never receive raw Stripe IDs" contract. Separately, subscription-state webhooks apply payloads unconditionally with no recency comparison, so a delayed older `customer.subscription.updated` can overwrite newer plan/status/period with stale values (self-healing, low-frequency).
- **Required changes:** HMAC-sign or encrypt the cursor/node-id payload with `TOKEN_SECRET` (mirror the idempotency-hash pattern) so `in_…` is not recoverable; persist the last-applied Stripe `event.created` and skip events predating it (`WHERE last_event_at < :eventCreated`).
- **Likely files/areas:** `apps/api/src/modules/billing/helpers/invoice-cursor.ts`, billing `subscription.ts` (sync/setStatus/downgrade), `apps/api/src/modules/billing/webhook/dispatch.ts`.
- **Tests required:** invoice cursor non-decodable; out-of-order webhook (B-then-A) is ignored.
- **Acceptance criteria:** raw Stripe IDs are not recoverable from any client-facing field/cursor; stale webhook payloads do not overwrite newer state.
- **Risks:** the out-of-order guard is hardening, not a spec requirement — lower urgency than the cursor. **Estimated scope:** Medium. **Independently:** Yes. **Blocks:** —. **Blocked by:** —

### WP-07: Activity-feed cursor losslessness + hardening (0013)

- **Priority:** P1
- **Status:** Not started
- **Source specs:** 0013
- **Source validation reports:** `0013-…validation.md` (CQ-1 cursor; CQ-3 totalCount; CQ-4/SEC-1 auth-before-parse; CQ-5/SEC-4 UUID validation)
- **Resolved decision references:** "make the activity cursor lossless regardless of insert cadence; keep inline links; compute `totalCount` first-page-only".
- **Problem:** the keyset cursor encodes `createdAt` via `toISOString()` (ms precision) while the column is `timestamptz` (µs); rows sharing a millisecond but with a larger microsecond fraction are silently dropped from every page under same-ms inserts (bursts / multiple rows per tx). Also: `totalCount` runs `COUNT(*)` on every page; input parsing runs before `requireWorkspacePermission`; `actorUserIds` isn't UUID-validated (non-UUID → 500 cast error).
- **Required changes:** make the cursor lossless (encode µs epoch / compare against the same expression, or align column precision); skip `totalCount` on non-first pages; reorder `requireWorkspacePermission` before parsing; UUID-validate + length-cap (>50 → INVALID_INPUT) `actorUserIds`.
- **Likely files/areas:** `packages/database` activity-log workspace-feed, `apps/api` activity feed-cursor helper + filter parsing, `packages/database` activity-log schema.
- **Tests required:** sub-millisecond pagination (the existing test pins one ms literal and cannot catch the bug); non-UUID `actorUserId` → INVALID_INPUT; >50 ids → INVALID_INPUT; auth-before-parse for a non-member.
- **Acceptance criteria:** no audit row is dropped regardless of insert cadence; clean errors on bad input.
- **Risks:** cursor format change must stay backward-tolerant for in-flight clients. **Estimated scope:** Medium. **Independently:** Yes. **Blocks:** —. **Blocked by:** —
- **Quick win bundled:** fix the `SidebarNav` Storybook story that uses a non-existent permission key (Activity nav item never exercised).

### WP-08: Remove the no-op `signOutOtherSessions` toggle (0011/0012)

- **Priority:** P0 (owner-mandated; low risk)
- **Status:** Not started
- **Source specs:** 0011, 0012
- **Source validation reports:** `0011-…` (CQ-2/DIFF-1), `0012-…` (CQ1)
- **Resolved decision references:** "remove the no-op `signOutOtherSessions` toggle (0011/0012); keep always-revoke".
- **Problem:** `changePassword` always revokes other sessions regardless of `input.signOutOtherSessions`, yet the field is plumbed through SDL/validation/form/UI and the success toast always says other devices were signed out — the UI presents a meaningful-looking choice that does nothing.
- **Required changes:** delete the field from `auth.schema.graphql`, `validation/auth.ts`, `password-change-form.ts`, and `password-tab.tsx`; run codegen; keep the always-revoke behavior (AC10).
- **Likely files/areas:** `apps/api/src/modules/auth/{schema/auth.schema.graphql,validation/auth.ts,mutations/change-password.ts}`, `apps/dashboard/src/modules/account/{lib/password-change-form.ts,components/password-tab.tsx}`.
- **Tests required:** existing change-password tests still assert other sessions are revoked; no field in the SDL.
- **Acceptance criteria:** the toggle is gone; password change still always revokes other sessions.
- **Risks:** none. **Estimated scope:** Small. **Independently:** Yes. **Blocks:** —. **Blocked by:** —

### WP-09: Authorize-first ordering sweep (0025 / 0026 / 0004 / 0013)

- **Priority:** P0
- **Status:** Not started
- **Source specs:** 0025, 0026, 0004 (0013 auth-before-parse is folded into WP-07)
- **Source validation reports:** `0025-…` (CQ-001/SEC-001), `0026-…` (SEC-1/CQ-4), `0004-…` (CQ-4/DIFF-3)
- **Resolved decision references:** "0004 uploader can always delete their own pending/failed file — reorder authz; allow deleting uploaded event-images even when the event is archived." (0025/0026 reorderings have no conflicting decision — they fix info-disclosure ordering.)
- **Problem:** `assertEventEditable`/existence runs **before** `requireEventPermission` in `createEventDate`/`updateEventDate`/`removeEventDate` (0025) and `reorderGuestlists` (0026), leaking archived/existence state to unauthorized callers (INVALID_INPUT/NOT_FOUND instead of FORBIDDEN). `deleteFile`'s event-image branch calls `assertEventEditable` and returns **before** the uploader-only fallback, wrongly blocking the uploader from cleaning up an event-image once the event is archived. `update-event` / membership mutations already authorize first — the codebase is internally inconsistent.
- **Required changes:** reorder `requireEventPermission` (settings-write / `guestlist.reorder`) before `assertEventEditable`/existence in all three date mutations and `reorderGuestlists`; in `deleteFile`, run the uploader-only fallback first and allow deleting uploaded/pending event-images on an archived event (reserve `assertEventEditable` for `setEventImage` link/unlink). Add a code comment that the editable-before-auth pattern must not be copied; audit remaining event-scoped mutations for the same ordering.
- **Likely files/areas:** `apps/api/.../events/mutations/{create,update,remove}-event-date.ts`, `apps/api/src/modules/guestlists/reorder-guestlists.ts`, `apps/api/src/modules/files/delete-file.ts` + `helpers/linking.ts`.
- **Tests required:** unauthorized caller → FORBIDDEN (not INVALID_INPUT/NOT_FOUND) on the 3 date mutations + `reorderGuestlists`; uploader deletes an archived-event image successfully.
- **Acceptance criteria:** authorization precedes existence/editability everywhere; no status info-leak; uploader cleanup works on archived events.
- **Risks:** must not weaken the write-block (still FORBIDDEN, just before the leak). **Estimated scope:** Small. **Independently:** Yes. **Blocks:** —. **Blocked by:** —

### WP-10: Strict assigned-item state machine + idempotent activity (0032 landed lifecycle)

- **Priority:** P0 (state machine) / P2 (idempotent activity)
- **Status:** Not started
- **Source specs:** 0032 (the assigned-item review lifecycle already landed in the attendees module)
- **Source validation reports:** `0032-…` (CQ-1/DIFF-4/SEC-5; CQ-2)
- **Resolved decision references:** "Add a strict assigned-item state machine + allocation guard (pending→approved/declined, approved→revoked, revoked→pending; block over-approval). Fixes 0032 CQ-1."
- **Problem:** `applyAssignedItemsStatus` applies any target status to any non-deleted row with **no source-status check and no allocation enforcement**; restore goes to pending unconditionally. Illegal jumps (`declined→approved`, `revoked→approved`) and over-approval are possible once orders/allocation exist. A no-op transition (target == current) still writes an activity row.
- **Required changes:** add a source-status state machine + allocation check in `assigned-item-status.ts`; short-circuit no-op transitions to avoid duplicate activity (mirror `approve-attendee.ts`); update the existing `assigned-item-status.integration.test.ts` that codifies the loose any-to-any behavior.
- **Likely files/areas:** `apps/api/src/modules/attendees/helpers/assigned-item-status.ts`, the approve/decline/revoke/restore-assigned-items mutations, `helpers/references.ts`.
- **Tests required:** illegal jumps blocked; legal transitions allowed; over-approval blocked; no-op writes no activity.
- **Acceptance criteria:** the lifecycle is strict; activity is idempotent.
- **Risks:** must not break the landed approve/decline/revoke happy paths. **Estimated scope:** Medium. **Independently:** Yes. **Blocks:** WP-24 (order layer builds on this). **Blocked by:** —

### WP-11: CSRF enforce-flip prerequisites (0021)

- **Priority:** P0 (prerequisites only — the flip itself is deferred)
- **Status:** Not started
- **Source specs:** 0021
- **Source validation reports:** `0021-…validation.md` (SEC1, CQ3, DIFF4, DIFF7)
- **Resolved decision references:** "0021 `/email/unsubscribe` = exempt via signed token; report-only failures → info-level metric; keep privacy-safe log fields."
- **Problem:** `POST /email/unsubscribe` is origin-exempt but **not** in `EXEMPT_EXACT_PATHS` and carries no `rs_csrf` cookie — harmless in report-only, but the enforce flip would 403 every unsubscribe. The dashboard has no `CSRF_VALIDATION_FAILED` mapping for the hand-rolled 403 envelope, and the integration harness threads only the cookie (not `x-csrf-token`), so flipping to enforce would 403 the whole authenticated suite.
- **Required changes:** add `/email/unsubscribe` to `EXEMPT_EXACT_PATHS` (trust the signed token, keep origin allow-list + token as defense-in-depth); add dashboard handling that re-bootstraps the CSRF token and retries once on a `CSRF_VALIDATION_FAILED` 403; thread the `rs_csrf` cookie + `x-csrf-token` header through `apps/api/test/helpers/graphql.ts`; emit a dedicated **info-level** metric for report-only failures (keep the debug line); update the spec closeout to document the unsubscribe exemption as a third enforce blocker.
- **Likely files/areas:** `apps/api/src/app/security/csrf.ts`, `apps/api/src/app/build-app.ts`, `apps/api/src/modules/email/routes/unsubscribe.ts`, `apps/dashboard/src/lib/urql-client.ts`, `apps/api/test/helpers/graphql.ts`, spec `0021`.
- **Tests required:** unsubscribe POST succeeds under the CSRF preHandler (report-only and after exemption); urql parses the 403 envelope + retries; a live operation attaches `X-CSRF-Token`; harness threads both on `POST /graphql`.
- **Acceptance criteria:** all three enforce blockers cleared so the flip becomes a small follow-up PR.
- **Risks:** **the enforce flip itself is OUT OF SCOPE** — it is gated on the monitoring window and the dashboard-CSP task (WP-27). **Estimated scope:** Medium. **Independently:** Yes. **Blocks:** the (separate) CSRF enforce flip. **Blocked by:** —

### WP-12: Invitation event-grant staleness handling (0008)

- **Priority:** P1 (drawer filter) / P2 (count + error placement)
- **Status:** Not started
- **Source specs:** 0008
- **Source validation reports:** `0008-…validation.md` (CQ-01/DIFF-03; CQ-03/DIFF-05; CQ-02/DIFF-04)
- **Resolved decision references:** "0008 frontend filters stale grants on drawer edit (+ test); `specificEventCount` counts only non-stale; surface invite row-errors at form level."
- **Problem:** when a pending invitation has a stale grant (deleted/archived event or deleted role), the drawer resubmits the full `eventGrants` replacement payload **including** the stale `(eventId,roleId)`; the backend validator rejects stale grants so the whole resend fails with a generic toast. `specificEventCount` counts raw `eventGrants.length` (includes stale); invite-dialog row-errors always attach to the last draft row.
- **Required changes:** filter classified-stale rows out of the replacement payload before an add/role-change; make `specificEventCount` count only non-stale grants; carry `targetGrant` so row-errors attach to the right row.
- **Likely files/areas:** `apps/dashboard` `invitation-details-tab.tsx`, `build-grant-replacement-payload.ts`, `submit-invite-member.ts`, invitations `fields.ts`.
- **Tests required:** drawer-edit-with-stale-grant resend succeeds (end-to-end); `specificEventCount` with a stale stored grant; row-error placement.
- **Acceptance criteria:** drawer edits succeed despite stale grants; counts and errors are accurate.
- **Risks:** none significant. **Estimated scope:** Small. **Independently:** Yes. **Blocks:** —. **Blocked by:** —

### WP-13: 0010 email completion — welcome email + purge guard + encryption tests

- **Priority:** P1 (owner-required feature)
- **Status:** Not started
- **Source specs:** 0010
- **Source validation reports:** `0010-…validation.md` (DIFF1/AC10; CQ3; task-07 test ACs)
- **Resolved decision references:** "0010 welcome email = required (implement); keep the template."
- **Problem:** AC10 requires `createWorkspace` to enqueue `system.workspace_ready.v1` for the user's **first** workspace via `existsAnyByUser`. The mutation has no enqueue, `existsAnyByUser` doesn't exist, and the `workspace-ready.tsx` template + catalog entry are orphaned. The body-purge guard uses falsy checks (a legitimately-empty string trips `BODY_PURGED`). Task-07 encryption/sensitive-enqueue tests are absent.
- **Required changes:** add `existsAnyByUser` to the memberships repo; best-effort `enqueueEmail(system.workspace_ready.v1)` after the owner-membership insert, published post-commit (via the WP-01 durable path); keep the template + catalog entry; fix the purge guard to use null checks.
- **Likely files/areas:** `apps/api/src/modules/workspaces/mutations/create-workspace.ts`, memberships repo, `packages/email/src/templates/workspace-ready.tsx`, email outbox `enqueue.ts` + `body-encryption.ts`.
- **Tests required:** welcome email enqueues only for the first workspace; encryption round-trip / wrong-key / malformed-envelope / nonce-uniqueness; sensitive enqueue persists encrypted with no raw token URL in plaintext columns; empty-vs-null body guard.
- **Acceptance criteria:** first-workspace welcome email is sent; no false `BODY_PURGED`; encryption ACs covered.
- **Risks:** depends on the durable publish path. **Estimated scope:** Medium. **Independently:** No (relies on WP-01). **Blocks:** —. **Blocked by:** WP-01

### WP-14: Notifications tab copy wiring (0019)

- **Priority:** P1
- **Status:** Not started
- **Source specs:** 0019
- **Source validation reports:** `0019-…validation.md` (CQ-1, DIFF-3, CQ-3)
- **Resolved decision references:** "0019 wire billing/email_change copy in the Notifications tab (billing prefs are user-facing)."
- **Problem:** `TYPE_COPY_KEYS` covers only 8 of 16 email families; the 6 billing families + `email_change_*` fall through to `UNKNOWN_TYPE_COPY_KEYS` and render the literal `{emailType}` (e.g. `system.billing.subscription_started`) even though localized copy exists in `account.ts`.
- **Required changes:** drive labels off the catalog — preferred: expose `labelKey`/`descriptionKey` via GraphQL and translate those (removes the duplicate source of truth, fixes DIFF-3); add an assertion tying labels to the catalog. Also dedupe `emailType` within `upsertMany`; remove the dead `listForUserAndTypes` repo method.
- **Likely files/areas:** `apps/dashboard` `notifications-tab.tsx`, `apps/api` email `preferences/catalog.ts`, `email.schema.graphql`, `apps/dashboard` i18n `account.ts`.
- **Tests required:** billing/email_change rows render localized copy (would have caught CQ-1); every category/type has a non-fallback label; multi-type configurable upsert returns the full refreshed catalog; max-50 rejection branch.
- **Acceptance criteria:** no raw type strings render; live billing toggles are labeled.
- **Risks:** GraphQL schema change → codegen. **Estimated scope:** Medium. **Independently:** Yes. **Blocks:** —. **Blocked by:** —

### WP-15: v2 Settings → General redesign + reusable `EventBasics*` (0025)

- **Priority:** P1
- **Status:** Not started
- **Source specs:** 0025
- **Source validation reports:** `0025-…validation.md` (DIFF-001/002/003/005; DIFF-004/CQ-004; TEST-001/002)
- **Resolved decision references:** "Build the v2 Settings → General redesign (v2 cards, remove the v1 Status block, inline archived `AlertMessage`, extract reusable `EventBasics*` for 0028 reuse)"; "Event lifecycle actions stay in the Settings danger zone (update 0025's spec; no shell-header menu)." (See [Notes](#notes) — overrides the report's "bless v1" and "move lifecycle to shell header" alternatives.)
- **Problem:** the code still renders the v1 `EventIdentitySettingsPanel` + a read-only Status block + a standalone archived banner `<p>`, not the v2 card layout (Event basics + Dates); the reusable `EventBasicsSection` / `EventBasicsSettingsForm` / `EventBasicsCreateForm` primitives don't exist, so 0028 can't reuse them. `updateEvent` regression tests can't even observe description/location (the GraphQL doc selects only `{id name}`).
- **Required changes:** build the v2 card layout; remove the v1 Status block; inline the archived `AlertMessage` in the basics card; extract `EventBasics*` primitives; consolidate the two parallel date save-state mechanisms; keep lifecycle in the danger zone and update the spec; resolve the implicit-Owner/Admin read-only access open question.
- **Likely files/areas:** `apps/dashboard/.../events/components/event-general-settings-view.tsx`, `.../event-general-settings/{event-identity-settings-panel,event-status-section,field-rows}.tsx`, new `EventBasics*` components.
- **Tests required:** `updateEvent` description/location persist + clear-to-null + max-length + activity-delta (extend the GraphQL doc); dual-key permission matrix (settings-only/update-only/both/neither/Owner-Admin) across `updateEvent` + date paths; event-membership workspace-isolation + grant-escalation/self-lockout resolver tests.
- **Acceptance criteria:** the General tab matches the v2 spec; 0028 can consume the extracted primitives.
- **Risks:** UI churn; coordinate with WP-16. **Estimated scope:** Large. **Independently:** Yes. **Blocks:** WP-16. **Blocked by:** —

### WP-16: create-event per-item guestlist-targeting control (0028)

- **Priority:** P1
- **Status:** Not started
- **Source specs:** 0028
- **Source validation reports:** `0028-…validation.md` (DIFF-3/CQ-1; CQ-4; CQ-3)
- **Resolved decision references:** "Add the per-item guestlist-targeting control to create-event (0028) — backend already supports it."
- **Problem:** the create-event item row exposes no guestlist-scoping control; `guestlistRowIds` is hard-set to `[]` on every add path, so created items are always "all guestlists" even though backend/validation/payload-builder/form-type all support `guestlistRowIds`/`guestlistIndices` (Task 10 AC requires targeting).
- **Required changes:** add a guestlist multi-select (analogous to `AppliesToControl` for dates) that writes `row.guestlistRowIds`; extract + unit-test the item-row applies-to mode/indices helper; resolve the dead `CreateEventFormState.slug` form state; decide the resolver index re-validation backstop.
- **Likely files/areas:** `apps/dashboard/modules/events/create-event/components/{event-create-item-row,event-create-items-section}.tsx`, `lib/create-event-payload.ts`.
- **Tests required:** item-row applies-to/guestlist helper unit test; create-path exact `item_guestlists` subset writes; plan-limit + overlap rejection on create.
- **Acceptance criteria:** items can be scoped to specific guestlists at create time.
- **Risks:** reuse the `EventBasics*` primitives from WP-15. **Estimated scope:** Medium. **Independently:** No. **Blocks:** —. **Blocked by:** WP-15

### WP-17: Remarks rename completion + same-day timestamp (0034)

- **Priority:** P1
- **Status:** Not started
- **Source specs:** 0034
- **Source validation reports:** `0034-…validation.md` (DIFF-3/CQ-1; CQ-2; CQ-3; CQ-4; CQ-5)
- **Resolved decision references:** "Rename `notes`→`remarks` end-to-end in the dashboard — view-model identifiers + URL segment included (full consistency)." (See [Notes](#notes) — overrides the report's "keep identifiers" alternative.)
- **Problem:** the remark card uses `shortDateTime`, so the spec's same-day "Today · HH:mm" never ships; the spec-named `formatRemarkTimestamp` is exported, unit-tested, but imported by nothing (dead code). The dashboard view-model retains the full `notes` vocabulary (`Note` type, `mapNotes`, `data.notes`, `AttendeeDetailNotesEditing`, the URL segment), backend/permissions keep `ATTENDEE_NOTES_*` constants, repo/resolver JSDoc still says "note", and a legacy `note_id` metadata key persists on remark activity.
- **Required changes:** add a `timeZone` parameter to `formatRemarkTimestamp` (it currently formats in local time while `shortDateTime` uses the event timezone) + a localized today label, and wire it into `mapNotes` (also removes the dead code); rename the dashboard view-model `notes` vocabulary end-to-end including the URL segment; sweep residual `note` naming in backend/permissions + JSDoc; rename the legacy `note_id` metadata key; delete orphaned i18n doc comments.
- **Likely files/areas:** `apps/dashboard/src/modules/attendees/{components/attendee-detail-page/attendee-detail-view-model.ts,lib/attendee-remark-timestamp.ts}`, attendees permission constants, `attendee-remarks.repo.ts` + resolvers, activity `metadata.ts`.
- **Tests required:** remark timestamp rendered-behavior test (with timezone, same-day vs not); `createdByTitle` null when the author is no longer an active member.
- **Acceptance criteria:** "Today · HH:mm" renders same-day; no residual `note` vocabulary; no timezone bug.
- **Risks:** broad rename — keep it mechanical; codegen if the URL segment route changes. **Estimated scope:** Medium. **Independently:** Yes. **Blocks:** WP-28 (0035 frontend waits on 0034). **Blocked by:** —

### WP-18: Ratify the permission-aware item-assign default (0029/0032)

- **Priority:** P1
- **Status:** Not started
- **Source specs:** 0029, 0032
- **Source validation reports:** `0029-…validation.md` (DIFF-001, DIFF-005)
- **Resolved decision references:** "Item-assign default is permission-aware: approved if the assigner holds `item.approve`, else pending"; "Keep the consolidated `item.approve` key; Event Guestlist Manager keeps `item.approve`." (See [Notes](#notes) — overrides the report's flat-pending recommendation.)
- **Problem:** `assignItem` currently defaults to `PENDING_REVIEW` → pending (the 0032 pull-forward) while spec 0029 said internal assign → approved; the existing test asserts "pending by default", so the 0029 acceptance criterion is unguarded.
- **Required changes:** update the `assignItem` resolver to the **permission-aware** default (approved when the assigner holds `item.approve`, else pending); update spec 0029 + a note in 0032; confirm Event Guestlist Manager retains `item.approve` and update the seeded-role table/docs.
- **Likely files/areas:** `apps/api/src/modules/attendees/**/assign-item.ts`, `roles.constants.ts`, specs `0029`/`0032`.
- **Tests required:** assign with `item.approve` → approved; without → pending (lock both branches).
- **Acceptance criteria:** the default matches the resolved decision; the test guards both branches.
- **Risks:** behavior-pinning test must flip in lockstep. **Estimated scope:** Small. **Independently:** Yes. **Blocks:** —. **Blocked by:** —

### WP-19: Build the 0035 check-in & item-issuing BACKEND

- **Priority:** P1 (owner: build the backend now)
- **Status:** Not started
- **Source specs:** 0035
- **Source validation reports:** `0035-…validation.md` (entire build; SEC-1/2/3; CQ-1; CQ-2)
- **Resolved decision references:** "0035 Check-in/Issuing: build the BACKEND now (tables/mutations/permissions/activity/one-active-check-in guard); flip the negative-guarantee tests in lockstep; frontend after 0034." Open-Q2 resolved: a single `item.issue` key gates both issue and undo-issue.
- **Problem:** the entire backend slice is unbuilt (no `check_ins` table, no enums, no issuing columns, no mutations); negative-guarantee tests actively assert absence.
- **Required changes:**
  - **Schema/migration:** `check_ins` table with a partial unique index on `attendeeId WHERE undone_at IS NULL` (undo-aware one-active-check-in) + prescribed indexes; `issue_source` + `issued_by_actor_type` enums; additive `assigned_items` issuing columns (`issued_at`/`issued_by_actor_type`/`issued_by_actor_id`/`issue_source`); generate the migration (confirm no migration collision with 0032/Briefing-owned `order_id`/`download_file_id`).
  - **Repos:** `check-ins.repo.ts` + `assigned-items.repo` issue/undo writes (undo clears `issued_*`), single-transaction with the mutation layer.
  - **Mutations:** `checkInAttendee`, `undoAttendeeCheckIn`, `issueAssignedItem(s)`, `undoIssueAssignedItem(s)` — event-scoped `requireEventPermission` (`checkin.perform/undo` + `item.issue`, ownership derived from the loaded record), single tx, activity sequence; reject pending/declined/soft-deleted items; same-event date boundary; forbidden writes write nothing; grouped issue skip-counts already-issued; one-active-check-in race → named `CONFLICT` (never 500) via the partial unique index + attendee row lock; workspace/event isolation.
  - **Permissions/activity:** `checkin.view/perform/undo` + `item.issue` keys, role expansion, register in `operational-event-permissions.ts`, bump the `permissions.constants.test` count; `checkin.performed/undone` + `assigned_item.issued/issue_undone` activity types + wrappers.
  - **GraphQL read surface:** `CheckIn` type, `Attendee.activeCheckIn` (DataLoader gated by `checkin.view`), `Attendee.lifecycleStage` (6-branch precedence), `AssignedItem.issuedAt/issueSource/issuedBy`; run codegen. Wire the currently mock-only `AssignedItemIssue`/`AssignedItemDownloadable` fields to persistence + issued/issuable counts.
  - Re-scope the negative-guarantee tests (`attendees-schema.integration.test.ts:55-98`, `types.test.ts:80-92`) to assert the positive state while keeping `order_id`/order-linkage assertions intact (0032-owned).
- **Likely files/areas:** `packages/database/src/schema/{check-ins,assigned-items,index}.ts` + enums + repos, `apps/api/src/modules/attendees/mutations/*`, `apps/api/src/core/{permissions,activity}/*`, `apps/api/schema/attendee.schema.graphql`, `apps/api/src/core/graphql/loaders/*`.
- **Tests required:** pure-predicate lifecycle precedence + id-determinism; one-active-check-in CONFLICT; undo + re-checkin; rejection of pending/declined/soft-deleted; same-event date boundary (±); grouped-issue skip-counts; undo-issue clears `issued_*`; orthogonality both directions; forbidden-write writes nothing; isolation; archived rejection; activity + denylist; per-mutation permission; re-scoped negative-guarantee tests.
- **Acceptance criteria:** the full backend slice ships with the one-active-check-in invariant enforced exactly as specified; CI green with flipped guarantee tests.
- **Risks:** large slice; migration collision; the one-active-check-in guard is the highest-risk correctness requirement. **Estimated scope:** Large. **Independently:** Yes (backend). **Blocks:** WP-28 (frontend). **Blocked by:** —

### WP-20: Error-code mapping refactor + small correctness fixes

- **Priority:** P2
- **Status:** Not started
- **Source specs:** 0006, 0007, 0009, 0023, 0001
- **Source validation reports:** `0006-…` (CQ-3, CQ-2), `0007-…` (CQ-3, CQ-4, CQ-5), `0009-…`, `0023-…` (CQ-2), `0001-…` (CQ1)
- **Resolved decision references:** "0007 apply the minimal `update-role` fix (`isNull(deletedAt)` in `updateCustom`'s WHERE)"; structured-error-codes refactor track.
- **Problem:** dashboard error mappers match **backend message strings** (`member-error-map.ts`, `role-error-map.ts`, `mapRequestEmailChangeError` `/differ/i`) instead of the stable `ApiError details.code`, so a backend copy edit silently degrades mapping. `restoreRole` (0001/0007) and email-change confirm (0023) surface a raw 500 on a concurrent unique-violation instead of `CONFLICT`/`EMAIL_ALREADY_IN_USE`. `update-role` lacks an `isNull(deletedAt)` guard (can edit a soft-deleted role). The revoke-invitation confirm has no `.catch`.
- **Required changes:** key dashboard mappers on `details.code`; map `clearDeletedAt`/confirm unique-violations to typed codes (apply `mapUniqueViolation`); add `isNull(deletedAt)` to `updateCustom`'s WHERE; add `.catch` to revoke-invitation.
- **Likely files/areas:** dashboard `member-error-map.ts`, `role-error-map.ts`, `mapRequestEmailChangeError`, `apps/api` `restore-role.ts`, `update-role` `updateCustom`, email-change confirm, `invitation-details-tab.tsx`.
- **Tests required:** mapper unit tests keyed on `details.code` (drift-proof); concurrent same-name restore → CONFLICT; confirm-time unique-violation → EMAIL_ALREADY_IN_USE; soft-deleted role not editable.
- **Acceptance criteria:** mappers survive backend wording changes; no raw 500 on the named races.
- **Risks:** none significant. **Estimated scope:** Medium. **Independently:** Yes. **Blocks:** —. **Blocked by:** —

### WP-21: Dead-code cleanup sweep

- **Priority:** P2 (P3 for cosmetic items)
- **Status:** Not started
- **Source specs:** 0002, 0004, 0005, 0008, 0009, 0010, 0011, 0014, 0018, 0019, 0023, 0024, 0025, 0026, 0028, 0033 (+ 0034 residual covered by WP-17, `signOutOtherSessions` by WP-08, orphaned `requestEmailVerification` by WP-02, relay by WP-01)
- **Source validation reports:** the per-spec CQ "dead code" findings.
- **Resolved decision references:** dead-code-cleanup refactor track; "remove unused `createIfSlugAvailable` after confirming the 0028 setup path doesn't use it".
- **Problem:** filled-placeholder scaffolding and forward seams left as dead code: Coming-soon scaffolding + unused `account.*` i18n keys (0009 — keep the helper keys per the decision; see [Notes](#notes)), dead worker enable flags + `forgotPasswordCollapseSeconds` (0010/0011), `RouteShellActionButton` (0002), `putObject` + `FilesRepository.markDeleted` (0004), unused slug-change helper (0005), `mapInviteError` wrapper (0008), dead transfer/drawer i18n + `isTransferOwnershipVisible` (0014), unreachable `googleIdentity` email fallback + unused `OAuthFailureReason` members (0018), dead `listForUserAndTypes` (0019 — folded into WP-14), redundant `isNotNull(requestedIp)` (0023), `eventSlugForAttempt` export visibility (0024), orphan status i18n keys (0025), unused `createIfSlugAvailable` (0026), dead `CreateEventFormState.slug` (0028), `canSubmitOrder` no-op stub (0033 — **keep until 0032 builds**).
- **Required changes:** remove or wire each item; **preserve forward-seams the held/deferred specs need** (`briefing_template_id`, order/portal enum seams, `canSubmitOrder`).
- **Likely files/areas:** as listed per spec above.
- **Tests required:** remove tests that only cover deleted helpers (e.g. `isTransferOwnershipVisible` test); ensure no live caller breaks.
- **Acceptance criteria:** no dead code except intentional, documented forward-seams.
- **Risks:** removing a seam a deferred spec depends on — guard against this. **Estimated scope:** Medium. **Independently:** Yes (do after feature work). **Blocks:** —. **Blocked by:** WP-01/02/08/14/17 resolve several items first.

### WP-22: Test-coverage uplift to the task-plan bar

- **Priority:** P1 (security-critical suites) / P2 (the rest)
- **Status:** Not started
- **Source specs:** 0018, 0011, 0026, 0025, 0004, 0036, 0001, 0002, 0013, 0029, 0010, 0012, 0007, 0023, 0027, 0028
- **Source validation reports:** the per-spec test-coverage sections.
- **Resolved decision references:** "0026 land the missing resolver-level integration tests"; "no MVP exclusions" (task-required tests are must-fix); test-coverage-uplift refactor track.
- **Problem:** resolver-level integration + permission-matrix coverage is materially below the task plans; the security-critical OAuth route/flow suite is entirely missing.
- **Required changes (highest-value first):**
  - **0018 (P1):** `google-oauth-start`/`callback` HTTP integration tests (JWKS-injected) covering state create/consume-once/replay-fail, cookie-clear-on-failure, intent=link session enforcement, and all flow negatives; `oauth-states` repo single-use test; avatar-import success/size-cap/MIME/timeout/storage-failure + integration.
  - **0011 (P1):** `packages/database` `password_resets` repo tests; `expires_at == now` boundary; concurrent consume / concurrent requests; enqueue-failure rollback; resetPassword identity-missing + identical-password rollback.
  - **0026 (P1):** resolver-level plan-cap, per-event uniqueness rejection, full custom-field update/archive/restore/reorder lifecycle, archive/restore idempotency, reorder negative table, 10-mutation permission table, ownership-chain NOT_FOUND.
  - **0025 (P1):** `updateEvent` field-observing tests + dual-key permission matrix (bundled with WP-15).
  - **0004 (P2):** `setUserAvatar` link/replace/unlink + cross-user rejection; visibility matrix; JPEG/WebP/SVG/GIF magic-byte fixtures.
  - **0036 (P2):** `attendee-dates.repo` tests + `dates_updated` metadata (bundled with WP-04).
  - **0001/0002/0013/0029/0010/0012/0007/0023/0027/0028 (P2):** `restoreRole` integration; auth-route-guard unauth→/login; sub-ms pagination (bundled with WP-07); lock the permission-aware assign default (bundled with WP-18); body-encryption/sensitive-enqueue (bundled with WP-13); session city/country capture; restore-role/role.updated metadata; activity-absence assertions; resolver-level item collision/targeting; create-path overlap rollback.
- **Likely files/areas:** the corresponding `*.integration.test.ts` + `packages/database` repo tests + dashboard `.test.ts`.
- **Tests required:** (this WP is the tests.)
- **Acceptance criteria:** the task-plan-required suites exist and pass; security-critical OAuth paths are integration-covered.
- **Risks:** none beyond effort. Consider adding coverage instrumentation (none exists repo-wide). **Estimated scope:** Large. **Independently:** Yes (parallelizable per spec). **Blocks:** —. **Blocked by:** several suites pair with their feature WP (07/13/15/18/04).

### WP-23: Docs sweep + spec status promotion

- **Priority:** P3
- **Status:** Not started
- **Source specs:** 0001, 0002, 0004, 0005, 0007, 0008, 0010, 0012, 0015, 0016, 0017, 0018, 0019, 0021, 0022, 0024, 0027, 0028, 0030, 0031, 0032, 0034, 0036
- **Source validation reports:** the per-spec `docUpdates`.
- **Resolved decision references:** "Docs sweep + status promotion" refactor track; the per-spec smaller decisions (0002 slug, 0005 inline alert, 0006 NOT_FOUND idempotency, 0015 reason accepted-and-ignored, 0016 reclassify to shipped, 0024 squash note, 0027 enum drift, 0030 partner matrix, 0031 deferral note, 0034 drop the "Notes" UI-label section).
- **Problem:** widespread doc drift — stale `apps/api/src/db/...` paths, squashed-migration narratives, cross-spec pull-forward cross-refs, and lagging spec statuses.
- **Required changes:** fix stale paths (0001/0012/0016/0017/0018/0019); add squashed-migration notes (0004/0015/0016/0017/0018/0024); cross-reference pull-forwards (assigned-item lifecycle 0032→0029, per-date limits→0027, `attendeeCount`/`audit_visibility`→0026, notes→remarks 0034, date-specific 0036); **promote 0024 → approved/shipped**; reconcile 0025/0028/0029/0030/0036 statuses (note 0036 "approved" overstated until the backfill lands); reclassify 0016 to shipped; record the 0031 deferral and the held 0032/0033 + `apps/external`/public-REST decisions; correct the 0021 closeout (report-only at debug, info-level metric, unsubscribe blocker); fix the 0027 Task-02 enum drift; record the 0030 seeded partner matrix; supersede the stale `status-audit.md` (covered only 0001–0023).
- **Likely files/areas:** `docs/specs/*.md`, `docs/domains/*`, `docs/dev/operating-manual.md`, `docs/tasks/status-audit.md`.
- **Tests required:** none (docs).
- **Acceptance criteria:** docs match `main`; statuses reflect real state; decisions recorded in the owning specs.
- **Risks:** none. Do after the feature WPs so statuses promote to truth. **Estimated scope:** Medium. **Independently:** Yes. **Blocks:** —. **Blocked by:** the feature WPs (for accurate statuses).

### WP-24: Partner orders layer (0032) — HELD

- **Priority:** P1-class when built (HELD now)
- **Status:** Not started (**Held** per 2026-06-17 owner decision)
- **Source specs:** 0032
- **Source validation reports:** `0032-…validation.md` (DIFF-1, SEC-1/2/3/4, CQ-3/4/DIFF-5)
- **Resolved decision references:** "0032 order layer + 0033 portal: HOLD both." (See [Notes](#notes) — the report classified the order layer "must fix before production"; the decision **holds** it.)
- **Problem (future build):** the entire order data model and module are unbuilt. The assigned-item review lifecycle (WP-10) is the only landed piece.
- **Required changes (when scheduled):** `order_status`/`order_approval_mode` enums; `orders` + `order_contacts` + `order_guestlist_access` + `order_item_allocations` + `order_portal_tokens` tables; `attendees.order_id` + `assigned_items.order_id` columns with FKs + server-side same-workspace/event ownership checks; the `apps/api/src/modules/orders` module (create/update/send/lifecycle, idempotent, illegal-transition rejection; portal token generate/rotate/revoke — hash-at-rest, non-null expiry, one-time display); `order.*`/`order.portal.*` permission keys + role seeding + per-resolver authz; Zod schemas; the `order_invite` email template (`containsTokenUrl:true`); send-order enqueues the invite in the same tx as the status change + token write (atomic outbox); repo-backed partner-order plan-limit counting (replace the `canSubmitOrder` stub + hardcoded `largestEventPartnerOrders:0`); replace the dashboard `orders/index.tsx` placeholder. Capture `ORDER_PORTAL_TOKEN_TTL_DAYS` and the create-vs-send counting policy.
- **Likely files/areas:** `packages/database/src/schema/*` + repos + enums, `apps/api/src/modules/orders`, `apps/api/schema/order.schema.graphql`, `packages/email/definitions.ts`, `apps/dashboard/.../orders/index.tsx`.
- **Tests required:** lifecycle/idempotency/no-cascade/allocation/token/plan-limit/permission/ownership/archived-event integration; ORD- formatter + portal-token shape + allocation-math unit; over-approval enforcement.
- **Acceptance criteria:** (defined when scheduled.)
- **Risks:** the portal (WP-25) is hard-blocked on this. **Estimated scope:** Large. **Independently:** No. **Blocks:** WP-25. **Blocked by:** WP-10 (state machine).

### WP-25: External order portal (0033) + `apps/external` — HELD / blocked

- **Priority:** P0-class isolation work when built (HELD now)
- **Status:** Not started (**Held**; hard-blocked by WP-24)
- **Source specs:** 0033
- **Source validation reports:** `0033-…validation.md` (DIFF-1/2/3/4, SEC-1/2/3, CQ-1/2)
- **Resolved decision references:** "New `apps/external` app hosts the external order portal + briefings + future public forms; transport = dedicated public REST endpoints on `apps/api` (token-scoped, isolated from the authenticated GraphQL surface)." All blocking open questions resolved 2026-06-17.
- **Problem (future build):** the entire token-authenticated public portal surface is absent and is the most security-sensitive part of the system.
- **Required changes (when scheduled):** build the portal in the new `apps/external` app over dedicated token-scoped public REST endpoints on `apps/api`; consume 0032's `order_portal_tokens` (hash-at-rest verify, mirror the `invitation-by-token` precedent) + `order_id` FKs; write portal-created attendees with `source=order_portal` + `order_id` + default pending; create portal item requests pending within the order allocation + `assigned_item.requested` activity; add the `partner_contact` activity actor + order-level `actor_label`; add the portal-editable custom-field config path; enforce allocation under a per-order advisory lock on submit (block, don't silently approve, over-allocation).
- **Likely files/areas:** `apps/external`, `apps/api` public REST routes + `build-app.ts`, `packages/database/src/schema/{attendees,assigned-items}.ts`, activity `types.constants.ts`.
- **Tests required (merge gate):** external-access isolation suite — single-order token scoping with zero workspace/event leakage; enumeration-safe failures; `requireAuth` never satisfiable by a portal token; dedicated rate-limit buckets + portal-origin allowlist (never broaden `DASHBOARD_ORIGIN`); token/referrer/path redaction; concurrent-submit allocation under the per-order lock.
- **Acceptance criteria:** (defined when scheduled; the isolation suite is a merge gate.)
- **Risks:** unauthenticated boundary — build with extreme care. **Estimated scope:** Large. **Independently:** No. **Blocks:** —. **Blocked by:** WP-24.

### WP-26: Event templates (0031) — DEFERRED

- **Priority:** P3 (deferred)
- **Status:** Not started (**Deferred** per 2026-06-17 owner decision)
- **Source specs:** 0031
- **Source validation reports:** `0031-…validation.md`
- **Resolved decision references:** "0031 Event Templates: deferred (the `briefing_template_id` slot stays an inert forward-seam)." (See [Notes](#notes) — the report recommended building the full vertical slice now; the decision **defers** it.)
- **Problem:** the entire feature is unbuilt. Per the decision, **do not build it**.
- **Required changes:** **none now.** Keep `guestlists.briefing_template_id` inert (do not close the FK or add a write path). Record the deferral in the 0031 spec; record that reads would gate on `event.view` (no dedicated `event.templates.view`), that preview + variable validation are out of scope, and that the `reusableTemplates` plan flag stays reserved.
- **Likely files/areas:** spec `0031` + `docs/domains/templates.md` (doc-only).
- **Tests required:** none until scheduled.
- **Acceptance criteria:** deferral documented; forward-seam untouched.
- **Risks:** none. **Estimated scope:** Small (doc-only). **Independently:** Yes. **Blocks:** —. **Blocked by:** —

### WP-27: Dedicated dashboard-CSP task

- **Priority:** P2
- **Status:** Not started
- **Source specs:** cross-cutting (0018 + 0020 AC15 deferrals)
- **Source validation reports:** summary "Roadmap / sequencing"; 0021.
- **Resolved decision references:** "A dedicated dashboard-CSP follow-up task owns enabling production CSP (absorbs the 0018 + 0020 AC15 deferrals)."
- **Problem:** production CSP is not enabled; the 0018/0020 CSP-related deferrals have no owner.
- **Required changes (when scheduled):** define and enable a production Content-Security-Policy for the dashboard; coordinate with the CSRF enforce flip (WP-11 clears the CSRF blockers separately).
- **Likely files/areas:** dashboard hosting/headers config, `apps/api`/`apps/dashboard` security middleware.
- **Tests required:** CSP-header presence + report-only → enforce path.
- **Acceptance criteria:** production CSP enabled without breaking app functionality.
- **Risks:** CSP can break inline scripts/styles — stage via report-only. **Estimated scope:** Medium. **Independently:** Yes. **Blocks:** —. **Blocked by:** —

### WP-28: 0035 check-in / item-issuing FRONTEND (after 0034)

- **Priority:** P1 (follow-on)
- **Status:** Not started (blocked by WP-17)
- **Source specs:** 0035
- **Source validation reports:** `0035-…validation.md` (DIFF-5 / action-plan step 2)
- **Resolved decision references:** "0035 frontend after 0034."
- **Problem:** the attendee-detail item-issuing affordances + derived lifecycle badge are unbuilt; the relevant fields are currently mock-only.
- **Required changes (when scheduled):** add item-issuing affordances + a derived lifecycle badge on attendee-detail, wiring the `AssignedItemIssue`/`AssignedItemDownloadable` fields to the WP-19 backend.
- **Likely files/areas:** `apps/dashboard` attendee-detail surfaces.
- **Tests required:** dashboard component/state tests + Storybook states.
- **Acceptance criteria:** check-in/issuing usable from the dashboard with a correct lifecycle badge.
- **Risks:** depends on the 0034 remarks redesign landing first. **Estimated scope:** Medium. **Independently:** No. **Blocks:** —. **Blocked by:** WP-17, WP-19.

---

## Cross-cutting refactor tracks

Solve these once, not per-spec (mirrors the summary's "Recommended refactor tracks"). Each maps to the WPs that carry it.

1. **Outbox durability backstop** — one reconciliation sweep (or activate/delete the dormant relay) covering both email (0010) and billing (0020) outboxes, + alerting on `manualRecoveryRequired` / oldest-queued-age. → **WP-01**.
2. **Authorize-first ordering** — every event-scoped mutation runs `requireEventPermission` before `assertEventEditable`/existence/input-parsing (0025, 0026, 0004, 0013). → **WP-09** (+ WP-07 for 0013 parse-order).
3. **Structured error codes** — replace backend message-string matching with `ApiError details.code` in dashboard mappers (0006, 0007, 0009, 0023). → **WP-20**.
4. **Entitlement recompute + usage completeness** — recompute `over_limit` on all plan-key/resource-changing paths; replace hardcoded usage zeros (attendees, partner-orders); emit AC15 structured logs (0022, 0020, 0032-when-built). → **WP-05** (+ WP-24 for partner-order counting).
5. **Docs sweep + status promotion** — stale `apps/api/src/db` paths, squashed-migration notes, cross-spec pull-forward cross-refs, lagging statuses. → **WP-23**.
6. **Dead-code cleanup** — filled-placeholder scaffolding (0009/0017/0034) + dead config seams (0010/0011); decide the domain-event relay's fate. → **WP-21** (+ WP-01 relay, WP-02/08/14/17 resolve specific items).
7. **Test-coverage uplift** — resolver-level integration + permission-matrix suites to the task-plan bar (0026, 0025, 0011, 0018, 0004, 0036, …). → **WP-22**.
8. **`notes → remarks` rename** — view-model identifiers + URL segment + backend/permissions/JSDoc + activity metadata key (0034, 0029). → **WP-17**.
9. **Assigned-item state machine** — strict source-status guard + allocation + idempotent activity (0032 landed; reused by the held order/portal). → **WP-10**.

---

## Test plan

Existing baseline (all green at validation time): `pnpm typecheck` / `lint` / `source-boundaries`; unit (api 532 / dashboard 1449 / worker 32); `apps/api` integration 569/569; `packages/database` integration 74/74. **No coverage instrumentation exists** — coverage is inferred from `.integration.test.ts` presence + Storybook; consider adding instrumentation alongside WP-22.

**New / missing test categories to add across the roadmap:**

- **Outbox durability (WP-01):** publish-failure-leaves-recoverable-row (email + billing); sweep idempotency / no double-delivery; stuck-queued-age alert.
- **Auth & sessions (WP-02/03/08/22):** unverified-user sign-in blocked (password/OAuth/invitation); resend rate-limit (per-user 5/hr, per-IP 20/hr); dummy-argon2 on the unknown reset path; `password_resets` repo tests (insert/find/supersede/markUsed across valid/expired/used/superseded); `expires_at == now` boundary; concurrent consume / concurrent requests; enqueue-failure + identity-missing + identical-password rollbacks; session city/country capture + refresh preservation.
- **OAuth (WP-22, P1):** start/callback HTTP integration (state create/consume-once/replay-fail, cookie-clear-on-failure, intent=link enforcement) + all flow negatives (unverified, no-merge, email mismatch, sub-on-other-user, duplicate identity, invitation expired/revoked/already-accepted/mismatch); `oauth-states` single-use repo test; avatar-import success/size/MIME/timeout/storage-failure + integration.
- **Billing/entitlements (WP-05/06):** over_limit-clears-on-upgrade (webhook + in-app); attendee recompute on create/delete/restore; guestlist `PLAN_LIMIT_EXCEEDED`; AC15 structured-log assertions; recompute with real counts; out-of-order webhook (B-then-A); invoice-cursor-non-decodable; publish-failure recoverable.
- **Authorization ordering (WP-09):** unauthorized caller → FORBIDDEN (not INVALID_INPUT/NOT_FOUND) on the 3 date mutations + `reorderGuestlists`; uploader deletes archived-event image.
- **Activity feed (WP-07):** sub-millisecond pagination; non-UUID / >50 `actorUserIds` → INVALID_INPUT; auth-before-parse; CF-value redaction surfacing.
- **Guestlists/custom fields (WP-22):** resolver-level plan-cap; per-event uniqueness rejection; full custom-field update/archive/restore/reorder lifecycle; archive/restore idempotency; reorder negative table; 10-mutation permission table; ownership-chain NOT_FOUND.
- **Events (WP-15/16):** `updateEvent` description/location persist/clear/max-length/activity-delta; dual-key permission matrix; event-membership isolation + grant-escalation/self-lockout; create-path overlap rollback; item-row applies-to/guestlist helper unit; exact `item_guestlists` subset.
- **Attendees / assigned items (WP-04/10/18):** date-removal active-only conflict (revoked/declined don't block); `dates_updated` metadata sorted; `attendee-dates.repo` tests; backfill migration test; source-status guard rejects illegal jumps + blocks over-approval; no-op-no-duplicate-activity; assign default both branches (with/without `item.approve`).
- **Check-in / issuing (WP-19):** lifecycle precedence + id-determinism (unit); one-active-check-in CONFLICT; undo+re-checkin; rejection of pending/declined/soft-deleted; same-event date boundary (±); grouped-issue skip-counts; undo-issue clears `issued_*`; orthogonality; forbidden-write-writes-nothing; isolation; archived rejection; activity + denylist; per-mutation permission; re-scoped negative-guarantee tests.
- **CSRF (WP-11):** unsubscribe POST under the preHandler (report-only + post-exemption); urql parses the 403 envelope + retries; live operation attaches `X-CSRF-Token`; enforce-mode harness test (deferred with the flip).
- **Email (WP-13/14):** welcome-email first-workspace enqueue; body-encryption round-trip/wrong-key/malformed/nonce; sensitive enqueue persists encrypted; Notifications copy renders localized for all 16 families.
- **Held/deferred (WP-24/25):** order lifecycle/allocation/token/permission/ownership integration; external-access isolation suite (merge gate) — token scoping, enumeration-safe, no `requireAuth` via portal token, rate-limit/origin, redaction, concurrent-submit lock.

---

## Suggested first implementation batch

A small, high-value batch that cuts production risk and touches few domains. All are P0/P1 with Small–Medium scope and no cross-domain churn:

1. **WP-03 — Password-reset timing parity** (Small; one mutation + one test) — closes the enumeration side-channel.
2. **WP-08 — Remove the no-op `signOutOtherSessions` toggle** (Small; SDL + form + codegen) — removes a false security affordance; owner-mandated.
3. **WP-09 — Authorize-first ordering sweep** (Small; reorder 5 mutations + tests) — closes the info-disclosure leaks uniformly.
4. **WP-04 — `0007` attendee-dates backfill + active-only date removal** (Medium; isolated to migrations + the attendees module) — fixes the empty-no-op data-integrity gap and the date-removal bug.
5. **Quick wins from WP-07/WP-17:** fix the `SidebarNav` Storybook permission key; wire `formatRemarkTimestamp` (with timezone) — removes dead code and ships the spec's timestamp.

This batch is self-contained (auth, attendees, events authz, one migration, two small UI/story fixes), leaves the larger durability/billing/build work (WP-01, WP-05, WP-19) for dedicated follow-up PRs, and produces immediately reviewable, low-blast-radius changes.

---

## Notes

### Documented conflicts (resolved decision wins; report recommendation recorded)

Per the brief, where a report's recommendation conflicts with a resolved decision, the roadmap follows the **decision** and records the conflict here:

1. **0031 templates — DEFER, not build.** The report recommended building the full vertical slice now (per the no-MVP-cuts directive) and closing the `briefing_template_id` FK/write path. **Decision defers 0031** and keeps the column an inert forward-seam → **WP-26** (doc-only). The would-be P0-class `template_media` file-reference isolation work applies only if/when rescheduled.
2. **0032 order layer / 0033 portal token / partner-order counting — HOLD, not "must fix before production".** The report classified the order data model, orders module, `order.*` permissions, portal-token model, send-order atomic enqueue, and repo-backed partner-order counting as must-fix. **Decision holds both** → **WP-24/WP-25** (future builds). The `canSubmitOrder` stub and `largestEventPartnerOrders:0` therefore stay until 0032 is scheduled.
3. **0034 remarks rename — full rename, not "keep identifiers".** The report offered re-affirming keeping the `notes` view-model identifiers as acceptable. **Decision requires the full rename including view-model identifiers and the URL segment** → **WP-17**.
4. **0029 assign default — permission-aware, not flat pending.** The report recommended ratifying a flat pending (review-first) default. **Decision = permission-aware** (approved when the assigner holds `item.approve`, else pending) → **WP-18**.
5. **0020 invoice cursor — enforce opacity, do not relax the spec.** The report's alternative was to amend the spec to "obfuscated, not opaque". **Decision = sign/encrypt the cursor** to meet the no-raw-Stripe-IDs contract → **WP-06**.
6. **0020/0022 recompute-off-webhook & in-app recompute & attendee counting — must-fix, not "nice to have / document deferral".** The report tiered the move-recompute-off-tx as nice-to-have and offered "document reliance on the webhook" / "document the deferral" alternatives for the in-app recompute and attendee counting. **Decision = all recompute paths + attendee counting are must-fix** → **WP-05** (move-off-tx is the P2 follow-on within it).
7. **0025 General — build v2, keep lifecycle in the danger zone.** The report offered blessing the shipped v1 layout and leaned toward moving lifecycle to the 0024 shell header. **Decision = build v2 + keep lifecycle in the Settings danger zone** (amend the spec) → **WP-15**.
8. **0018 existing-password-no-Google-identity — keep generic `/oauth-error`.** The report's "nice to have" suggested a friendlier redirect to `/login` with guidance. **Decision = keep the generic `/oauth-error` landing** (reconcile docs only) → **WP-23**.
9. **0009 profile helper i18n keys — render, do not drop.** The report offered "render the copy OR drop the keys". **Decision = render** the helper copy (`profile.firstName/lastName/language/timezone.helper`, `profile.timezone.unset`); only the `comingSoon`/`google.subtitle` keys get pruned → **WP-21** prunes only the latter; the helper copy is rendered in **WP-21**'s 0009 scope per DIFF-5.

### Assumptions & sequencing risks

- **0013 activity cursor (WP-07) is classified P1 but sequenced in Phase 1** because the overall-summary fix-order lists it under tier-1 "must fix before production" (silent audit-row loss undermines the feature's purpose). Treat it as Phase-1 work despite the P1 label.
- **Behavior-pinning tests must flip in lockstep** with their fix: the 0036 conflict-check test (WP-04), the 0029 "pending by default" test (WP-18), the loose any-to-any assigned-item test (WP-10), and the 0035 negative-guarantee tests (WP-19). Landing the fix without flipping the test breaks CI.
- **Ordering dependencies:** WP-01 → WP-13 (welcome-email rides the durable publish path); WP-15 → WP-16 (0028 reuses the extracted `EventBasics*`); WP-17 → WP-28 (0035 frontend waits on 0034); WP-10 → WP-24 → WP-25 (state machine → order layer → portal). WP-21 dead-code items for `signOutOtherSessions`/`requestEmailVerification`/`formatRemarkTimestamp`/relay are resolved by WP-08/02/17/01 — run WP-21 after them.
- **The CSRF enforce flip itself is out of scope.** WP-11 only clears the three enforce blockers; flipping `CSRF_MODE` to enforce is a separate PR gated on the report-only monitoring window and coordinated with the dashboard-CSP task (WP-27).
- **`canPublishEvent` wiring (0022 AC5 publish-block) is deferred** as a genuine cross-spec dependency — there is no `publishEvent` mutation yet (event-mode). This is the one entitlement sub-clause that legitimately waits, per the general rule.
- **Migration collision watch (WP-19):** confirm no other in-flight spec adds `check_ins` / issuing columns; `order_id` / `download_file_id` remain 0032 / Briefing-owned.
- **`apps/external` is greenfield:** WP-25 introduces a new app and a new public-REST transport surface on `apps/api` — budget for new build/deploy/security wiring, not just feature code.
- **Forward-seams to preserve during cleanup:** `guestlists.briefing_template_id` (0031), order/portal enum seams + `canSubmitOrder` (0032/0033), the `domain_events` relay only until WP-01 decides its fate. Do not delete these as "dead code" while their owning spec is deferred/held.

---

## Appendix A — Complete action inventory (all 505 actions → WP)

> Every recommended action extracted from the 35 reports, grouped by spec, each
> mapped to the work package that absorbs it. This is the completeness ledger:
> the body details P0/P1 in full; this appendix guarantees **nothing — small or
> big — is dropped.** Tags: `WP-NN` = absorbing work package; `none` = explicitly
> no-action per a resolved decision; `HELD`/`DEFERRED` = future build. Full
> per-action detail lives in the linked source report. Counts per spec are in
> brackets.

#### 0001 — Core Foundation [11]
- [P2] Add restoreRole integration test coverage → WP-22
- [P2] Make restoreRole concurrent name-conflict return typed CONFLICT → WP-20
- [P3] Optionally log catalog drift in toGraphQLRole → WP-21
- [P3] Drop cosmetic 'as PermissionKey' cast in assignability.ts → WP-21
- [P3] Add 'plain acceptWorkspaceInvitation creates active membership + zero event memberships' assertion → WP-22
- [P2] Add restoreRole EVENT-scope custom role edge-case test → WP-22
- [P3] Fix stale db/schema and db/repositories paths in 0001 spec → WP-23
- [P3] Document that createEvent returns an immediately-active event → WP-23
- [P3] Note Admin role excludes workspace-lifecycle + billing keys in spec → WP-23
- [P3] Add cross-references for item_assigner, partner.* grants, events Relay connection, gated permissionCatalog → WP-23
- [P3] Document SEC1 hardening additions in their owning later specs → WP-23

#### 0002 — Dashboard Shell and Workspace Navigation [13]
- [P1] Add auth-route-guard tests for unauth→/login redirect + auth-form predicates → WP-22
- [P2] Resolve CQ-1: dual workspaceBySlug fetch at the boundary (document or consolidate) → WP-21
- [P3] Add inline rationale comment for the dual loader/useQuery design → WP-23
- [P2] Resolve CQ-2: remove or implement vestigial RouteShellActionButton → WP-21
- [P2] Resolve CQ-3: derive events query variables from VariablesOf instead of hand-typing → WP-21
- [P2] Extend index-redirect branch tests → WP-22
- [P2] Add missing buildEventsVariables view-mapping tests (upcoming/past/archived) → WP-22
- [P3] Replace outdated spec-reference JSDoc in index-redirect → WP-23
- [P3] Update spec: routes are full directory trees, not placeholders (DIFF-1) → WP-23
- [P3] Update spec: sidebar nav expansion (DIFF-2) → WP-23
- [P3] Update spec: create-workspace slug is required-with-auto-derive (DIFF-3) → WP-23
- [P3] Update spec: workspace not-found uses generic copy (DIFF-4) → WP-23
- [P3] Update spec: error mapping centralized in lib/form-errors.ts (DIFF-5) → WP-23

#### 0004 — Files and Media [20]
- [P0] Fix deleteFile archived-event blocker for event-image files (CQ-4/DIFF-3) → WP-09
- [P2] Add setUserAvatar integration coverage (zero today) → WP-22
- [P2] Add visibility matrix test (status × linked? × deleted? × caller) → WP-22
- [P2] Add magic-byte fixtures for JPEG/WebP allowed + SVG/GIF rejected → WP-22
- [P2] Add concurrent completeFileUpload race test → WP-22
- [P2] Add deleteFile-while-pending then complete race test → WP-22
- [P2] Add schema-introspection test (File hides internals; no restoreFile) → WP-22
- [P2] Add replace-doesn't-delete-previous test assertion → WP-22
- [P3] Reconcile loadLinkableFile scope-mismatch error code FORBIDDEN vs INVALID_INPUT (CQ-2) → WP-23
- [P2] Remove putObject from production StorageProvider interface (CQ-3) → WP-21
- [P2] Make test storage stub getObjectStream throw on missing key (CQ-1) → WP-22
- [P3] Add File serialization guard for storageKey (CQ-5) → WP-21
- [P2] Remove unused FilesRepository.markDeleted method → WP-21
- [P2] De-duplicate storage TTL/maxBytes constants and metadataFromHeaders helper → WP-21
- [P3] Update 0004 spec: event-image requires event.update AND event.settings.manage (DIFF-2) → WP-23
- [P3] Update 0004 spec: users.avatar drop precondition is historical (DIFF-1) → WP-23
- [P3] Update 0004 spec: document File.urlExpiresAt field → WP-23
- [P3] Update 0004 spec: clarify deleteFile gate for pending/failed event-images (DIFF-3) → WP-23
- [P3] Note orphan-cleanup cron remains a deferred operational follow-up → WP-23
- [P3] Add named state machine + expired-retry to dashboard useFileUpload (DIFF-4) → WP-21

#### 0005 — Workspace Settings [13]
- [P2] Replace unsound WorkspaceSettingsRecord cast with narrowed IdentityWorkspace type → WP-21
- [P2] Remove or wire in unused shouldOpenWorkspaceSlugChangeDialog helper and its test → WP-21
- [P2] Decide unknown identity-autosave error UX (inline alert per decision) and align code/spec → WP-23
- [P2] Slim WorkspaceSettingsFragment logo selection to avoid over-fetching FileFields → WP-21
- [P2] Unify reserved-slug validation between autosave decision and RHF schema → WP-21
- [P2] Add test asserting unknown identity error renders root inline alert (not toast) → WP-22
- [P2] Confirm set-workspace-logo file.linked/unlinked + logoFileId integration coverage in files module → WP-22
- [P2] Add direct unit test for real slug-confirmation path (requiresConfirmation) → WP-22
- [P2] Add edge-case tests: post-confirm SLUG_TAKEN draft retention and Escape-restore → WP-22
- [P3] Update spec slug-change dialog copy to match shipped UrlSlugPreview UX (DIFF-1) → WP-23
- [P3] Mark Task 06 / Time & region spec superseded by 0016 (DIFF-2) → WP-23
- [P3] Update danger-zone spec/handoff for 0014/0015 actions; remove Delete-workspace placeholder → WP-23
- [P3] Introduce IdentityWorkspace type to clarify identity-only invariant → WP-21

#### 0006 — Workspace Members and Invitations [10]
- [P2] Deduplicate member-list sort-key/direction readers → WP-21
- [P2] Add error handling (.catch) to revoke-invitation confirm action → WP-20
- [P2] Replace fragile error-string matching with stable error-code discriminator → WP-20
- [P3] Add actor_type='user' conjunct (or comment) to member-feed inclusion SQL → WP-23
- [P2] Add Task-02 SQL-query-counter anti-N+1 batching test → WP-22
- [P2] Test removeWorkspaceMember already-removed (NOT_FOUND) contract → WP-22
- [P3] Update spec for unconditional self-target role-change rejection (DIFF-1) → WP-23
- [P3] Update spec for full OPERATIONAL_EVENT_PERMISSION_KEYS allEvents definition (DIFF-2) → WP-23
- [P3] Update SDL spec snippet for WorkspaceMember.activity filter + totalCount (DIFF-3) → WP-23
- [P3] Document already-removed remove-member contract in spec (DIFF-4) → WP-23

#### 0007 — Workspace Roles and Permissions [13]
- [P2] Import canonical OPERATIONAL_EVENT_PERMISSION_KEYS in dashboard filter (drop hardcoded 38-entry set) → WP-21
- [P2] Add restoreRole integration tests (happy path + name-conflict) → WP-22
- [P2] Add isNull(deletedAt) to updateCustom WHERE clause (prevent editing soft-deleted role) → WP-20
- [P2] Map clearDeletedAt unique-violation to CONFLICT in restore-role → WP-20
- [P2] Map mutation errors on stable details.code instead of backend message strings → WP-20
- [P2] Extract shared offset-cursor encode/decode helper → WP-21
- [P2] Add updateRole role.updated {field:{from,to}} metadata test → WP-22
- [P2] Add Task-02 SQL-statement-count batching assertion → WP-22
- [P2] Add explicit negative assertion that permissions_changed metadata omits final key list → WP-22
- [P3] Update spec: permissionCatalog is gated permissionCatalog(workspaceId) → WP-23
- [P3] Update spec: privilege-escalation guards exist on both assign paths → WP-23
- [P3] Align spec wording for assignment-list sort: (createdAt,id) → WP-23
- [P3] Add three permission-key error branches to mapCreateRoleError for parity (optional) → WP-20

#### 0008 — Workspace Invitation Event Grants [19]
- [P1] Filter stale grants out of drawer resend payload (CQ-01/DIFF-03) → WP-12
- [P2] Add real N+1 / batch-load assertion to eventGrants resolver test → WP-22
- [P3] Add 'Will receive on accept' affordance + i18n key on valid grant rows (DIFF-02) → WP-12
- [P2] Fix invite-dialog row-level error placement (CQ-02/DIFF-04) → WP-12
- [P2] Make specificEventCount count only non-stale grants (CQ-03/DIFF-05) → WP-12
- [P3] Add comment noting grant-validation reads run outside invite transaction (CQ-04) → WP-23
- [P2] Add positive custom-event-role-in-same-workspace grant success test → WP-22
- [P2] Add re-parented-event skip-at-accept test → WP-22
- [P2] Add specificEventCount-with-stale-stored-grant test → WP-22
- [P2] Add empty-eventGrants-clears-prior test → WP-22
- [P2] Remove unused mapInviteError back-compat wrapper → WP-21
- [P2] Consider shared dedupeGrants helper to reduce duplication → WP-21
- [P3] Trim contradictory narrative comment in idempotency test → WP-23
- [P2] Reorder validation to remove event-existence enumeration oracle (SEC-03, optional) → WP-21
- [P3] Update spec UI Notes for flatter i18n keys (DIFF-01) → WP-23
- [P3] Document the subset-grantability (anti-escalation) check in spec (DIFF-06) → WP-23
- [P3] Confirm AC1/AC2 doc amendments landed in specs 0001 and 0006 → WP-23
- [P3] Update spec to reflect specificEventCount count wording (DIFF-05 doc side) → WP-23
- [P3] Update spec for 'Will receive on accept' affordance requirement (DIFF-02 doc side) → WP-23

#### 0009 — User Account and Profile [15]
- [P2] Remove dead Coming-soon scaffolding (CQ-1) → WP-21
- [P2] Prune unused account.* i18n keys (CQ-2) → WP-21 *(keep helper keys; only comingSoon/google.subtitle — see Notes #9)*
- [P2] Render per-field helper copy (DIFF-5) → WP-21
- [P2] Unify avatar size limit at 5MB → WP-21
- [P2] Drive LanguageField onValueChange off the Language enum (CQ-3) → WP-21
- [P2] Handle partial-success in useProfileForm submit (CQ-4) → WP-21
- [P2] Add updateMe({}) empty-patch no-op integration test → WP-22
- [P2] Add language round-trip test via separate me query → WP-22
- [P3] Add timezone length-boundary validation test (optional) → WP-22
- [P2] Reconsider mapRequestEmailChangeError regex coupling → WP-20
- [P3] Update 0009 spec for Save-footer flow (DIFF-1) → WP-23
- [P3] Update 0009 spec for editable email + Verified badge (DIFF-2) → WP-23
- [P3] Update 0009 spec for filled placeholder tabs (DIFF-3) → WP-23
- [P3] Document intentional replace:false on openAccountDialog (DIFF-4) → WP-23
- [P3] Document structural notes: i18n per-namespace files; DB schema/repos in packages/database → WP-23

#### 0010 — Transactional Email Infrastructure [25]
- [P0] Add automatic durability backstop for committed outbox rows (SEC1) → WP-01
- [P1] Implement createWorkspace first-workspace welcome email (DIFF1/AC10) → WP-13
- [P2] Resolve orphaned domain-event relay subsystem (CQ1) → WP-01
- [P2] Remove or consume dead email-worker enable flags (CQ2) → WP-21
- [P2] Fix purge guard to use null checks instead of falsy checks (CQ3) → WP-13
- [P3] Add defensive status=queued predicate to claimDue UPDATE (CQ4) → WP-21
- [P3] Document or implement encryption key rotation path (CQ6) → WP-23
- [P3] Wire capture provider stdout log (DIFF7) → WP-21
- [P3] Harden internal health route safeCompare against length-leak timing (SEC2) → WP-21
- [P3] Consider adding expiry to public unsubscribe token (SEC3) → WP-21
- [P3] Track plaintext recipient_email retention as compliance follow-up (SEC4) → WP-23
- [P1] Add body-encryption round-trip and failure-mode unit tests (task 07) → WP-13
- [P1] Add test proving sensitive enqueue persists encrypted with no raw token URL (AC16) → WP-13
- [P2] Add claimDue batch concurrency test under real SKIP LOCKED (AC11) → WP-22
- [P2] Add computeBackoffMs envelope + flaky-provider backoff-sequence tests (AC12) → WP-22
- [P2] Add retention/maintenance/tickOnce end-to-end tests (AC13/AC14) → WP-22
- [P2] Extend invitation integration test: outbox row contents + render-failure rollback (AC9) → WP-22
- [P2] Add welcome-email test once AC10 is implemented (DIFF1) → WP-13
- [P2] Add publish-failure-after-commit and lease-lost edge-case tests → WP-01
- [P3] Document body-encryption envelope grammar → WP-23
- [P3] Document no-poller-fallback invariant and link canonical pubsub-migration doc → WP-23
- [P3] Comment coarse 4xx-as-permanent error mapping → WP-23
- [P3] Reconcile spec AC3/AC5 and module-layout drift → WP-23
- [P3] Document out-of-scope growth and point to owning specs → WP-23
- [P3] Resolve forgotPasswordCollapseSeconds forward hook (CQ5) → WP-21

#### 0011 — Password Reset and Password Change [16]
- [P0] Add dummy-argon2 timing parity on unknown-account path (SEC-1) → WP-03
- [P0] Remove no-op signOutOtherSessions flag end-to-end (CQ-2/DIFF-1) → WP-08
- [P1] Add packages/database repo-level tests for password_resets table → WP-22
- [P1] Add expires_at == now boundary test (treated as expired) → WP-22
- [P1] Add concurrency tests for token consume and reset requests → WP-22
- [P1] Add enqueue/render-failure rollback test for requestPasswordReset → WP-22
- [P1] Add resetPassword identity-missing and identical-new-password rollback tests → WP-22
- [P2] Strengthen malformed-vs-DB-rejection token test separation; assert cookie clearing → WP-22
- [P2] Add redaction unit test for reset/change sensitive fields → WP-22
- [P2] Remove or wire dead collapse-window config (CQ-1/DIFF-2) → WP-21
- [P2] Re-emit generic invalid-link message for malformed token shape (CQ-3) → WP-21
- [P2] Thread caller's now into revokeAllForUser (CQ-4) → WP-21
- [P3] Update spec/tasks: drop collapse-window requirement; reconcile config (DIFF-2) → WP-23
- [P3] Update spec: reset token is exactly 24 base64url chars (DIFF-3) → WP-23
- [P3] Update docs: signOutOtherSessions flag removed (DIFF-1) → WP-23
- [P3] Update task05 doc: reset link uses ?token= query shape → WP-23

#### 0012 — Session Management [13]
- [P0] Remove the no-op "Sign out of other devices" toggle → WP-08
- [P2] Add backend integration coverage for cf-ipcity/cf-ipcountry capture → WP-22
- [P2] Extend myActiveSessions integration test to assert city/country through resolver → WP-22
- [P2] Add end-to-end test that revokeAllOtherSessions leaves current session usable → WP-22
- [P2] Extend refresh-token preservation test to cover city/country → WP-22
- [P3] Strengthen weak IP assertion in sessions integration test → WP-22
- [P2] Hoist duplicated integration test helpers into shared module → WP-22
- [P3] Optional: tighten verifyAccessTokenIgnoringExpiry clockTolerance for logout → WP-21
- [P3] Add dedicated account.sessions.title key or document nav-label reuse → WP-23
- [P3] Doc fix DIFF1 — correct stale paths + consolidated migration references → WP-23
- [P3] Doc fix DIFF2 — update spec i18n key names to shipped set → WP-23
- [P3] Doc fix DIFF3 — update task-03 prose to NOT_FOUND + single atomic UPDATE → WP-23
- [P3] Doc fix DIFF4 — update spec to richer session-row subtext composition → WP-23

#### 0013 — Workspace Activity Feed [17]
- [P1] Make keyset cursor lossless to stop silent audit-row loss (CQ-1) → WP-07
- [P2] Fix SidebarNav story mock permission key (CQ-2) → WP-07
- [P2] Skip totalCount COUNT(*) on non-first pages (CQ-3) → WP-07
- [P2] Reorder authorization before input parsing (CQ-4/SEC-1) → WP-07
- [P2] UUID-validate actorUserIds before query (CQ-5/SEC-4) → WP-07
- [P2] Add sub-millisecond pagination test to lock the CQ-1 fix → WP-07
- [P2] Add actorUserIds length-cap test (>50 → INVALID_INPUT) → WP-07
- [P2] Add non-UUID actorUserId behavior test (CQ-5) → WP-07
- [P2] Add custom-field-value redaction-through-feed test → WP-22
- [P2] Extract dashboard FORBIDDEN handling into a testable helper and test it → WP-22
- [P3] Extract named constant for default workspace-only event scope literal → WP-21
- [P3] Document cursor ms-precision contract in encode JSDoc → WP-23
- [P3] Reconcile spec with shared modules/activity module + flat route (DIFF-1) → WP-23
- [P3] Reconcile spec on since==until semantics (DIFF-2) → WP-23
- [P3] Reconcile spec on inline links vs whole-row activation (DIFF-3) → WP-23
- [P3] Reconcile spec on scope-helper signature + soft-deleted-role exclusion (DIFF-4) → WP-23
- [P3] Reconcile spec on test file/function names (DIFF-5) → WP-23

#### 0014 — Member Self-Leave and Ownership Transfer [10]
- [P2] Add post-transfer graphcache invalidation for activity feed parity → WP-21
- [P2] Remove unused i18n keys from rejected drawer/UserMenu iteration → WP-21
- [P2] Remove dead isTransferOwnershipVisible function and its test → WP-21
- [P3] Clarify assertCallerCanManageOwnerTarget Owner-only call → WP-21
- [P3] Optionally comment redundant active-status filtering in danger zone → WP-23
- [P2] Add deactivated-workspace rejection tests for leave and transfer → WP-22
- [P2] Add leaveWorkspace over-limit-recompute test → WP-22
- [P3] Reconcile spec/docs: leave/transfer affordances live in Settings Danger Zone only → WP-23
- [P3] Document fail-fast Owner-target ordering (DIFF-1) in spec → WP-23
- [P3] Document transfer SDL flat-args form with no permission key (DIFF-2) → WP-23

#### 0015 — Workspace Deactivation and Deletion [14]
- [P2] Add restore-on-active test expecting WORKSPACE_NOT_DEACTIVATED → WP-22
- [P2] Add restorableWorkspace null-for-Owner-on-active-ws test → WP-22
- [P2] Add restorableWorkspace cross-ws NOT_FOUND test → WP-22
- [P2] Add new activity types to expectNoSensitiveActivityMetadata set → WP-22
- [P2] Strengthen restore metadata assertion to check previously_deactivated_at → WP-22
- [P2] Strengthen deactivation email assertion (template vars + Owner-only zero-recipient) → WP-22
- [P2] Document restorableWorkspace error code swallow/propagate mapping (CQ-1) → WP-23
- [P2] Trim workspace name in typed-name confirm matcher (CQ-2) → WP-21
- [P3] Paginate / move email enqueue out of deactivation transaction (CQ-3, future) → WP-21
- [P3] Spec update: deactivation guard lives in resolveMembershipAccess (DIFF-1) → WP-23
- [P3] Spec update: accept throws WORKSPACE_DEACTIVATED, not INVALID_INPUT (DIFF-2) → WP-23
- [P3] Spec update: deactivateWorkspace passes allowDeactivated:true (DIFF-3) → WP-23
- [P3] Resolve DIFF-4: document deactivate reason as accepted-and-ignored → WP-23
- [P3] Spec/task audit-note update: migration squashed into 0000_breezy_siren.sql (DIFF-5) → WP-23

#### 0016 — Workspace Default Preferences [13]
- [P3] Reclassify 0016 from shipped-with-gaps to shipped → WP-23
- [P2] Gate timezone field aria-describedby on (fallback || preview) → WP-21
- [P2] Consolidate duplicated preference validation tests → WP-22
- [P2] Key buildTimeRegionUpdatePayload on a discriminated union instead of `as` casts → WP-21
- [P3] Plan migration/UX for defaultLocale values leaving the allowlist (no action now) → none
- [P2] Add a deactivation integration case sending a preference field → WP-22
- [P3] Reword use-update-workspace.ts JSDoc re urql cache freshness → WP-23
- [P3] Align 'save' vs 'submit' vocabulary in time-region-preferences.ts → WP-21
- [P3] Update spec: event-create form exists and fulfills D3 forward contract → WP-23
- [P3] Update spec/task paths: DB in packages/database + squashed migration → WP-23
- [P3] Update spec: FIELD_LABELS activity-label file path → WP-23
- [P3] Document native disabled vs aria-disabled residual for read-only fields → WP-23
- [P3] Note spec: section subtitle copy is a shorter paraphrase → WP-23

#### 0017 — Email Verification [16]
- [P0] Gate login.ts and OAuth/invitation sign-in paths to reject unverified users → WP-02
- [P0] Add an unverified-state resend affordance wired to requestEmailVerification → WP-02
- [P0] Correct the false EmailField login-gating docstring → WP-02
- [P2] Update spec 0017 §Non-Goals to reflect required email verification → WP-23
- [P2] Add per-user (5/hr) and per-IP (20/hr) resend-bucket RATE_LIMITED tests → WP-22
- [P2] Add requestEmailVerification enqueue-failure rollback test → WP-22
- [P2] Add register enqueue-failure test (registration succeeds, no active token) → WP-22
- [P2] Add concurrent resend and concurrent verify tests → WP-22
- [P2] Add token-hash collision retry test → WP-22
- [P2] Add auth rate-limit detector unit assertion for operation/field names → WP-22
- [P2] Restore Profile-tab resend helper tests; strengthen firstName-fallback coverage → WP-22
- [P0] Re-wire or document the orphaned requestEmailVerification mutation → WP-02
- [P3] Comment consumeIfActive as the authoritative source of truth in verifyEmail → WP-23
- [P3] Document the isNotNull(requestedIp) resend-bucket filter → WP-23
- [P3] Fix stale migration and .env paths in spec 0017 (DIFF-2) → WP-23
- [P3] Reconcile task 02 repo method names with implementation → WP-23

#### 0018 — Google OAuth Social Sign-in [14]
- [P0] Add OAuth start/callback + flow integration tests (JWKS-injected) → WP-22
- [P0] Add oauth-states repo single-use integration test → WP-22
- [P1] Expand avatar-import unit tests + add integration test → WP-22
- [P2] Assert google_identity_linked email enqueue in tests → WP-22
- [P2] Add API-side safe-next + cookie round-trip/expiry tests → WP-22
- [P2] Map avatar failure reasons to coarse enum (avoid near-raw err.message) → WP-21
- [P2] Remove unreachable User.googleIdentity email fallback → WP-21
- [P3] Remove unused OAuthFailureReason members → WP-21
- [P3] Add comment explaining two-step nonce binding in callback → WP-23
- [P3] Decide redirect for existing-password-no-Google-identity case (DIFF-1) → WP-23 *(decision: keep generic /oauth-error — see Notes #8)*
- [P3] Reconcile spec/task docs: squashed migration + split flow files (DIFF-2) → WP-23
- [P3] Record verified-Google-email initializes email_verified_at (DIFF-3) → WP-23
- [P3] Reconcile account-tab link path doc drift (DIFF-4) → WP-23
- [P3] Confirm split flow + dispatcher structure for doc update (Open Q3) → WP-23

#### 0019 — Transactional Email Preferences [17]
- [P1] Wire billing + email_change copy into the Notifications tab (CQ-1) → WP-14
- [P2] Remove dead listForUserAndTypes repo method (and decide findByUserAndType) → WP-14
- [P2] Remove or expose unused catalog labelKey/descriptionKey/sourceTemplateKeys (DIFF-3) → WP-14
- [P2] Consolidate duplicated type→copy-key mapping and category ordering → WP-14
- [P2] Dedupe emailType within upsertMany batch (CQ-3) → WP-14
- [P2] Add test: billing/email_change rows render correct localized copy → WP-14
- [P2] Add negative test: unsubscribe page never echoes decoded user id / logs raw token → WP-22
- [P2] Add test: max-50 mutation rejection (post-51-entries → INVALID_INPUT) → WP-22
- [P2] Add token rejection tests: cross-secret and same-length signature bit-flip → WP-22
- [P2] Add test: multi-type configurable upsert returns full refreshed catalog → WP-22
- [P3] Add readability comment: enqueue preference-enforcement namespace scope → WP-23
- [P3] Add readability comment: unsubscribe GET renders opaque unverified token → WP-23
- [P3] Update spec Email Catalog to promote email_change/google/billing families (DIFF-1) → WP-23
- [P3] Update spec/audit paths for packages/database + squashed migration (DIFF-2) → WP-23
- [P3] Optional: derive domain-separated subkey for unsubscribe token (SEC-4) → WP-21
- [P3] Optional: schedule opaque-token-table fallback for visible user id (SEC-2/SEC-3) → WP-23
- [P3] CQ-2: no action — duplicate-vs-mandatory validation order (informational) → none

#### 0020 — Billing and Subscription MVP [14]
- [P0] Restore outbox durability with a reconciliation sweep over stale billing rows → WP-01
- [P0] HMAC-sign or encrypt the invoice cursor/node id (no raw Stripe IDs) → WP-06
- [P0] Add out-of-order subscription-event guard using last-applied event.created → WP-06
- [P2] Move recomputeOverLimit off the webhook transaction onto the 0022 reconciler/worker → WP-05
- [P2] Clarify or drop the decorative FOR UPDATE lock in changePlan classify phase → WP-21
- [P2] Add out-of-order webhook (B-then-A) integration test → WP-06
- [P2] Add concurrent webhook + user mutation race test on the same billing row → WP-06
- [P2] Add invoice cursor opacity (non-decodable) test → WP-06
- [P1] Add test that publishBillingActionRequested failure leaves outbox row recoverable → WP-01
- [P2] Resolve AC15 production CSP ownership (dashboard CSP task) → WP-27
- [P3] Update spec: push-trigger outbox model (poller removed) + durability sweep → WP-23
- [P3] Update spec: over_limit now written by shipped 0022 → WP-23
- [P3] Update spec: canonical billing route slug is `plans` with `upgrade` redirect → WP-23
- [P3] Update spec: Stripe env vars live in root .env.example, required only in prod → WP-23

#### 0021 — CSRF Double-Submit Token Hardening [18]
- [P0] Exempt POST /email/unsubscribe from CSRF before enforce flip (SEC1) → WP-11
- [P0] Add dashboard CSRF_VALIDATION_FAILED handling (re-bootstrap + retry) (CQ3) → WP-11
- [P0] Thread cookie + x-csrf-token through API integration test harness (DIFF4) → WP-11
- [P1] Emit dedicated info-level metric for report-only CSRF failures (DIFF7) → WP-11
- [P1] Add integration test for POST /email/unsubscribe under the CSRF preHandler → WP-11
- [P2] Add dashboard live-operation header-attach test → WP-22
- [P2] Add end-to-end enforce-mode harness test through POST /graphql → WP-22
- [P2] Fix ensureCsrfBootstrap concurrent-first-call race + concurrency test (CQ1) → WP-21
- [P3] Add JSDoc to isCsrfExempt clarifying safe-method short-circuit (CQ4) → WP-23
- [P2] Extract rotateCsrfCookie helper for the 4 auth-establishment sites → WP-21
- [P3] Reconcile Activity Log / logged CSRF fields with spec (DIFF6) → WP-23
- [P3] Rewrite spec closeout / blocker-1 narrative for now-awaited bootstrap (DIFF1) → WP-23
- [P2] Document the unsubscribe enforce blocker in the spec closeout (SEC1 doc) → WP-23
- [P3] Document the LOG_LEVEL=debug monitoring requirement / debug-vs-warn rationale → WP-23
- [P3] Reconcile auth.md spec-status 'approved' vs actual 'shipped-with-gaps' (DIFF5) → WP-23
- [P3] Optionally update spec to renamed EXEMPT_EXACT_PATHS constant (DIFF2) → WP-23
- [P3] Optionally reconcile spec test filenames with actual files (DIFF3) → WP-23
- [P3] Add app.tsx comment tying csrfReady gate to spec 0021 AC2 → WP-23

#### 0022 — Plan Limits and Enforcement [12]
- [P0] Recompute over_limit on Free→paid upgrade webhooks (created + checkout) → WP-05
- [P0] Recompute over_limit on in-app immediate plan change (upgrade) → WP-05
- [P1] Wire attendee counting into usage read model + recompute on create/delete/restore → WP-05
- [P2] Wire canPublishEvent into publishEvent when that mutation lands (AC5 sub-clause) → WP-05 *(deferred cross-spec dep)*
- [P1] Emit spec-required structured logs (limit_rejected, over_limit_entered/cleared) → WP-05
- [P1] Add integration tests for upgrade-clears, guestlist enforcement, attendee recompute, logs → WP-05
- [P2] Acquire workspace advisory lock before recompute in count-decreasing mutations → WP-05
- [P3] Optionally surface remaining-seat hint in invite UI → WP-21
- [P3] Fix stale doc comments in can-publish-event.ts and read-model placeholders → WP-23
- [P3] Complete Task-01 doc amendments: 0022 cross-refs + operating-manual section → WP-23
- [P3] Update task-06 spec wording: planDowngradeOverrun returns FORBIDDEN not NOT_FOUND → WP-23
- [P3] Reconcile spec/doc: downgrade overrun surfaced in change-plan modal → WP-23

#### 0023 — Account Email Address Change [22]
- [P3] Resolve cancellation-notification email decision (drop per owner) → WP-23
- [P2] Add activity-log-absence assertions after request/confirm/cancel → WP-22
- [P2] Add structured-log content/redaction assertions → WP-22
- [P2] Use distinct dev defaults for confirm vs cancel token secrets (CQ-1) → WP-21
- [P2] Map confirm-time unique-violation to EMAIL_ALREADY_IN_USE (CQ-2) → WP-20
- [P2] Short-circuit malformed tokens in cancel landing state (CQ-3) → WP-21
- [P2] Drop token-collision retry loop or document divergence (CQ-4) → WP-21
- [P2] Remove redundant isNotNull(requestedIp) in repo (CQ-5) → WP-21
- [P2] Dedupe action-token regex into one shared constant → WP-21
- [P2] Add per-IP daily rate-limit test coverage → WP-22
- [P2] Add dashboard helper branch tests (confirm-result + request-error map) → WP-22
- [P2] Add end-to-end test: old-email password-reset no longer resolves after change → WP-22
- [P2] Add email-template snapshot tests → WP-22
- [P2] Strengthen supersede test to assert NEW token confirms → WP-22
- [P2] Strengthen rate-limit test to prove a 4th non-terminal attempt is blocked → WP-22
- [P3] Remove deactivated-user email-change rejection clause from spec → WP-23
- [P3] Keep request email enqueue transactional (per owner decision) → none *(already correct)*
- [P3] Reconcile spec to inline-editable pending email field (DIFF-1) → WP-23
- [P3] Reconcile AC11/task 09 to say Google tab for divergence hint (DIFF-3) → WP-23
- [P3] Reconcile spec to random cancel token + stored hash (DIFF-4) → WP-23
- [P3] Reconcile spec to GraphQL cancelEmailChangeByToken + dashboard landing (DIFF-5) → WP-23
- [P3] Reconcile task error codes to repo ErrorCode registry (DIFF-6) → WP-23

#### 0024 — Event Dashboard Shell and Routing [7]
- [P2] Add eventBySlug integration test for UNAUTHENTICATED path → WP-22
- [P2] Add eventBySlug integration test for deactivated-workspace branch → WP-22
- [P2] Add explicit eventBySlug test for UUID-shaped slug resolving to null → WP-22
- [P2] Optionally dedupe event/slug.ts vs workspace/slug.ts via shared helper → WP-21
- [P2] Make eventSlugForAttempt module-private or accept the export → WP-21
- [P3] Document DIFF-1 squashed slug migration in spec/tasks → WP-23
- [P3] Promote spec 0024 from ready-for-review to approved/shipped → WP-23

#### 0025 — Event Settings and Memberships [18]
- [P0] Reorder authorization before editability check in event-date mutations (CQ-001/SEC-001) → WP-09
- [P0] Add unauthorized-caller tests for the three date mutations → WP-09
- [P1] Add updateEvent description/location persist/clear/max-length/activity-delta tests (TEST-001) → WP-15
- [P1] Add dual-key permission-matrix tests for updateEvent + date paths (TEST-002) → WP-15
- [P1] Build v2 Settings>General redesign (DIFF-001/002/003/005) → WP-15
- [P2] Keep event lifecycle actions in Settings danger zone; update 0025 spec (DIFF-004/CQ-004) → WP-15/WP-23 *(decision keeps danger zone — see Notes #7)*
- [P2] Add eventMemberships workspace-isolation integration tests (SEC-003) → WP-22
- [P2] Add resolver-level grant-escalation, self-lockout, revoke-metadata tests (SEC-002) → WP-22
- [P2] Add getLockedRemoveRowId helper unit test → WP-22
- [P3] Surface a soft refresh-error state for debounced date refresh (CQ-003) → WP-15
- [P3] Add page-head aggregate Saved/Saving tag if v2 is pursued (DIFF-006) → WP-15
- [P3] Make last-date remove lock status-aware (DIFF-008) → WP-15
- [P3] Reconcile i18n date keys namespace in spec (DIFF-007) → WP-23
- [P2] Sweep orphan status.title / status.statusLabel i18n keys → WP-15
- [P2] Consolidate the two parallel date save-state mechanisms (duplication) → WP-15
- [P3] Update spec to record shipped backend hardening → WP-23
- [P3] Document getChipRowDefaults unknown-kind fallback as runtime-drift defense (CQ-002) → WP-23
- [P2] Resolve Open Question on surfacing implicit Owner/Admin access read-only → WP-15

#### 0026 — Guestlists and Custom Fields [11]
- [P0] Fix reorderGuestlists auth ordering (authorize before existence check) → WP-09
- [P1] Add missing Task-10 resolver-level integration coverage → WP-22
- [P1] Add ownership-chain mismatch/foreign-id NOT_FOUND test (SEC-2) → WP-22
- [P2] Compute no-content update diff from content-only patch (CQ-1) → WP-21
- [P2] Widen code_prefix collision suffix space (CQ-2) → WP-21
- [P2] Use max(sort_order)+1 or document dense-ordering invariant (CQ-3) → WP-21
- [P2] Deduplicate guestlist vs custom-field reorder flows + option-value generation → WP-21
- [P2] Remove unused createIfSlugAvailable write-repo method → WP-21
- [P3] Document attendeeCount/customFields(filter:)/audit_visibility as 0029-owned (DIFF-1) → WP-23
- [P3] Document checkbox-required as value-time rule owned by 0029 (DIFF-2) → WP-23
- [P2] Confirm CF value redaction via audit_visibility when CF values logged (SEC-3) → WP-22

#### 0027 — Items [14]
- [P2] Leave guestlist-removal preflight helper in place as future-path contract (CQ-1) → none *(keep)*
- [P2] Dedupe reorder exact-set validation between resolver helper and repo guard (CQ-2) → WP-21
- [P2] Centralize quantityLimitMode/assignmentScope defaulting in one shared helper (CQ-3) → WP-21
- [P3] No change to Item.dates/targetGuestlists field-resolver error behavior (CQ-4) → none
- [P3] Add JSDoc marking assertExactReorderSet as a defensive backstop → WP-23
- [P2] Add resolver-level integration test: per-event name collision returns CONFLICT → WP-22
- [P2] Add resolver-level test: same-workspace wrong-event guestlist reference rejected → WP-22
- [P2] Add GraphQL-surface test: archiving a guestlist preserves item targeting → WP-22
- [P2] Add ownership-chain negative test: unauthorized foreign-event item(id) lookup → WP-22
- [P3] Update 0027 spec: assignmentScope/quantityLimitMode non-null in SDL (DIFF-1) → WP-23
- [P3] Update 0027 spec Non-Goal: per-date numeric limits now implemented (DIFF-2) → WP-23
- [P3] Update 0027 spec UI Notes: date/guestlist/scope/limits + Rules tab shipped (DIFF-3) → WP-23
- [P3] Fix Task-02 doc enum drift (5 enums + 6 categories incl. equipment) → WP-23
- [P3] Flip Task-09 final-gate checkboxes now that test health is green → WP-23

#### 0028 — Event Create and Lifecycle [15]
- [P1] Add per-item guestlist-targeting control to create-event item row → WP-16
- [P2] Add createEvent date-overlap rejection + full rollback integration test → WP-22
- [P2] Extract and unit-test the item-row applies-to mode/indices helper → WP-16
- [P2] Resolve dead CreateEventFormState.slug form state → WP-21
- [P2] Decide on resolver index re-validation backstop → WP-16
- [P2] Add createEvent plan-limit rejection integration test → WP-22
- [P2] Add derived-slug collision exhaustion test → WP-22
- [P2] Add exact item_guestlists subset-write integration test → WP-16
- [P2] Add resolver-level endsAt==startsAt rejection test inside multi-date payload → WP-22
- [P2] Tighten happy-path activity assertion to exact set/order → WP-22
- [P3] Add optional frontend event.create route guard on events/new → WP-21
- [P3] Update Task 13 to shipped danger-zone lifecycle placement → WP-23
- [P3] Update 0028 spec API for CreateEventSetupItemInput fields → WP-23
- [P3] Document shared overlap helper and promote spec 0028 from in-progress → WP-23
- [P3] Simplify dense quantityLimitMode defaulting ternary → WP-21

#### 0029 — Attendees, Custom Field Values and Basic Item Assignment [13]
- [P1] Ratify and lock internal-assign default = permission-aware (not flat pending) → WP-18 *(see Notes #4)*
- [P1] Confirm Event Guestlist Manager retains item.approve → WP-18
- [P3] Reconcile spec UI Notes to as-built attendee detail route → WP-23
- [P2] Decide related-attendee relationship directionality (DIFF-006) → WP-23
- [P2] Rename legacy note_id metadata key and note vocabulary on remark activity → WP-17
- [P2] Fix mismatched JSDoc on assign-eligibility predicate and inline if unused → WP-21
- [P2] Extract shared valuesEqual/isEmptyValue helper → WP-21
- [P2] Batch assigned-item activity inserts (or document per-unit design) → WP-21
- [P1] Lock the chosen item-assign default with an explicit test → WP-18
- [P2] Add display-number cross-event-vs-cross-workspace scenario test → WP-22
- [P3] Document that 0032/0034/0036 slices landed atop 0029 foundation → WP-23
- [P3] Update seeded-role table for item.approve → WP-23
- [P3] Note order-linkage deferral to 0032 in spec → WP-23

#### 0030 — Workspace Partners and Partner Contacts [9]
- [P2] Reconcile seeded partner-role matrix (DIFF-1) with ratified broad matrix → WP-23
- [P2] Confirm single-primary-contact rule allows zero primaries → WP-23
- [P3] Sync docs/domains/partners.md with partner.contacts.restore + partnerActivity (DIFF-2) → WP-23
- [P2] Unify list-row archive/restore confirmation to shared ConfirmDialog (CQ-1) → WP-21
- [P2] Attach dedicated website error message to partnerWebsiteSchema (CQ-2) → WP-21
- [P2] Add explicit partnerActivity pagination/cursor test → WP-22
- [P2] Add demo-seeder single-primary validity test → WP-22
- [P2] De-duplicate partner GraphQL operation strings across integration test files → WP-22
- [P3] Promote spec 0030 from draft once DIFF-1 ratified → WP-23

#### 0031 — Event Templates Foundation [12] — DEFERRED (see Notes #1)
- [P3] Build data layer: templates table + enums + repo + migration → WP-26 (DEFERRED)
- [P3] Add template_media file kind + all file touchpoints → WP-26 (DEFERRED)
- [P3] Close guestlists.briefing_template_id FK + add validated write path → none *(keep inert forward-seam)*
- [P3] Add event.templates.manage permission + seeded roles + dashboard allowlist → WP-26 (DEFERRED)
- [P3] Add template.* activity types + domain wrappers → WP-26 (DEFERRED)
- [P3] Build template.schema.graphql SDL + Zod create/update validators → WP-26 (DEFERRED)
- [P3] Build templates API module (resolvers/mutations/mapper/fields/activity/DataLoader) → WP-26 (DEFERRED)
- [P3] Validate template_media file_id references (workspace/event isolation) → WP-26 (DEFERRED)
- [P3] Build dashboard inline master-detail templates editor + guestlist briefing selector → WP-26 (DEFERRED)
- [P3] Add full backend + dashboard test coverage for templates → WP-26 (DEFERRED)
- [P3] Generate task directory for 0031 (or note spec-direct build) → WP-26 (DEFERRED)
- [P3] Resolve 0031 open questions + add Approval Record → WP-26/WP-23 *(record deferral now)*

#### 0032 — Partner Orders and Internal Review [14]
- [P0] Add strict assigned-item state machine + allocation guard (CQ-1/DIFF-4/SEC-5) → WP-10
- [P2] Make assigned-item review activity idempotent (CQ-2) → WP-10
- [P1] Build the order data model (5 tables, 2 enums, order_id columns) → WP-24 (HELD; see Notes #2)
- [P1] Build the apps/api orders module (create/update/send/lifecycle + portal token) → WP-24 (HELD)
- [P1] Add order.* permissions, role seeding, per-resolver authz, Zod, email template, dashboard → WP-24 (HELD)
- [P2] Wire repo-backed partner-order plan-limit counting (CQ-3/CQ-4/DIFF-5) → WP-24 (HELD)
- [P3] Decide consolidated vs split item review permission key (DIFF-2) → WP-23 *(decision: consolidated)*
- [P3] Reconcile 0032 spec: lifecycle pulled forward + restore/pending status (DIFF-3/DIFF-2) → WP-23
- [P3] Document intended state machine in assigned-item-status helper → WP-10/WP-23
- [P1] Implement portal token model for fail-closed 0033 portal (SEC-2) → WP-24 (HELD)
- [P1] Validate order_id writes for same workspace/event (SEC-3) → WP-24 (HELD)
- [P1] Send-order email must enqueue invite in same tx as status+token (SEC-4) → WP-24 (HELD)
- [P3] Decide whether plan limit counts at order create or send → WP-24 (HELD)
- [P3] Confirm review keys for seeded Guestlist Manager event role → WP-18/WP-23 *(decision: keep item.approve)*

#### 0033 — External Order Portal [16] — HELD/blocked by 0032 (see Notes #2)
- [P1] Build 0032 (Partner Orders) before starting 0033 → WP-24 (prerequisite)
- [P1] Resolve blocking Open Questions before task planning → WP-25 *(resolved 2026-06-17)*
- [P0] Build token-authenticated public portal surface (DIFF-1) → WP-25 (HELD)
- [P0] Consume 0032 order_portal_tokens with hash-at-rest verify + order_id FKs (DIFF-2) → WP-25 (HELD)
- [P1] Add partner_contact activity actor value + order-level actor_label (DIFF-3) → WP-25 (HELD)
- [P1] Add portal-editable custom-field config path (DIFF-4) → WP-25 (HELD)
- [P1] Implement portal-created attendees seam (source=order_portal, order_id, pending) → WP-25 (HELD)
- [P1] Implement portal item requests within allocation + assigned_item.requested activity → WP-25 (HELD)
- [P0] Make external-access isolation suite a merge gate (SEC-1) → WP-25 (HELD; merge gate)
- [P0] Enforce allocation under per-order advisory lock on submit (SEC-2) → WP-25 (HELD)
- [P0] Define order.*/order.portal.* authorization keys in 0032 (SEC-3) → WP-24 (HELD)
- [P2] Remove/replace canSubmitOrder no-op stub (CQ-1) → WP-24 *(keep stub until 0032 builds)*
- [P2] Track reserved-but-unwritten enum seams (CQ-2) → none *(keep seams)*
- [P3] Add precondition banner to 0033 spec (blocked-by-0032) → WP-23
- [P3] Record partner_contact actor decision in 0033 spec → WP-23
- [P3] Note existing activity metadata denylist in 0033 spec → WP-23

#### 0034 — Attendee Notes/Remarks Redesign and Member Title [13]
- [P1] Render same-day "Today · HH:mm" remark timestamp (wire formatRemarkTimestamp into mapNotes) → WP-17
- [P2] Sweep residual `note` naming in backend/permissions (CQ-2) → WP-17
- [P2] Sweep repo/resolver JSDoc that still calls remarks "note" (CQ-4) → WP-17
- [P2] Delete orphaned i18n doc comments (CQ-5) → WP-17
- [P2] Rename dashboard view-model `notes` vocabulary end-to-end (CQ-3) → WP-17 *(full rename — see Notes #3)*
- [P2] Add test: createdByTitle is null when author no longer an active member → WP-22
- [P2] Add test: updateWorkspaceMember on a removed/inactive membership → NOT_FOUND → WP-22
- [P2] Replace dead/non-representative timestamp formatter unit test → WP-17
- [P3] Add explicit ReadOnly remarks story coverage → WP-22
- [P3] Delete the stale "Notes" UI-label section from the 0034 spec (DIFF-2) → WP-23
- [P3] Update spec: cross-workspace updateWorkspaceMember returns NOT_FOUND (DIFF-1) → WP-23
- [P3] Fix migration references in the 0034 spec (rename is 0004, title is 0003) → WP-23
- [P3] Promote 0034 spec Status from "in progress" once the must-fix lands → WP-23

#### 0035 — Attendee Check-in and Item Issuing [14]
- [P1] Build check_ins table + 2 enums + assigned_items issuing columns + migration → WP-19
- [P1] Implement check-ins.repo + assigned-items.repo issue/undo writes → WP-19
- [P0] Implement the six check-in/issuing mutations with event-scoped auth + tx + activity → WP-19
- [P0] Implement the one-active-check-in race guard (partial unique index + row lock → CONFLICT) → WP-19
- [P0] Enforce check_ins workspace/event isolation and same-event date boundary → WP-19
- [P1] Build the GraphQL read surface (CheckIn, activeCheckIn loader, lifecycleStage, issuing fields) + codegen → WP-19
- [P1] Add 4 permission keys + role expansion + permissions.constants.test count bump → WP-19
- [P1] Add 4 activity types + wrappers (checkin.performed/undone, assigned_item.issued/issue_undone) → WP-19
- [P1] Re-scope the negative-guarantee tests in lockstep with the 0035 backend build (CQ-1) → WP-19
- [P1] Write the full backend test plan alongside implementation → WP-19
- [P2] Build frontend item-issuing affordances + lifecycle badge (after 0034 ships) → WP-28
- [P2] Wire mock-only AssignedItemIssue/AssignedItemDownloadable fields to persistence (CQ-2) → WP-19
- [P3] Generate a task directory (or note spec-direct build) to track the work → WP-23
- [P3] Add Approval Record and negative-guarantee-test coupling note to the spec → WP-23

#### 0036 — Date-Specific Attendees [14]
- [P0] Implement attendee-dates backfill as a new 0007 migration → WP-04
- [P1] Exclude revoked/declined items from date-removal conflict check → WP-04
- [P2] Sort activity dates_updated 'from' list with the canonical comparator → WP-04
- [P2] Extract and reuse a single compareEventDates comparator → WP-04
- [P3] Fix mislabeled JSDoc on itemAssignmentScopeAllowsAttendees → WP-04
- [P2] Lock attendee row in applyAttendeeDateChange for write symmetry → WP-04
- [P2] Add packages/database repo test for attendee-dates.repo → WP-22
- [P2] Add attendee.dates_updated activity-metadata test → WP-04
- [P1] Add backfill migration test once the real backfill lands → WP-04
- [P2] Strengthen integration tests for single-date, zero-date, conflict edge paths → WP-22
- [P2] Review over-exposed asserts in assign-eligibility → WP-21
- [P3] Update spec UI Notes: inline detail date editor is implemented → WP-23
- [P3] Reconcile spec 'approved' status with unimplemented backfill → WP-23
- [P3] Clarify Activity Log spec section that both from/to use (startsAt,name,id) order → WP-23

### Coverage check

505 actions total: **32 P0 + 50 P1** detailed in the work-package bodies; **221 P2 + 202 P3** assigned above. Every action maps to a WP, to `none` (explicit no-action per a resolved decision), or to a HELD/DEFERRED future build. No recommendation was dropped.
