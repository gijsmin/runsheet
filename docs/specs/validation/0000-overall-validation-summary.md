# 0000 — Overall Validation Summary

Cross-cutting synthesis of the per-spec validation reports in this folder. Covers all **35 specs** (0001–0036; 0003 retired). Generated 2026-06-17.

> **Update note (2026-06-28).** Since this audit, **0031 templates shipped its foundation** (the typed `TemplateDocument` editor, briefing rendering [0037], and template assignment [0038]); the typed-block **formalization** layer (definitions, capabilities, required-block validation, subject, hybrid locked-action, preview) is pending. Treat the "0031 templates unbuilt / Missing" references below as **audit-time** status — see the current [0031 validation record](0031-event-templates-foundation.validation.md) and the rewritten [0031 spec](../0031-event-templates-foundation.md). (0033/0035/0032-order-layer remain unbuilt as stated.)

Each spec was deep-validated against its task directory (where one exists) and the **actual code + tests**, then every serious finding was **adversarially re-verified** against the source before inclusion. Test commands were run for real: `pnpm typecheck`/`lint`/`source-boundaries` ✅, unit (api 532 / dashboard 1449 / worker 32) ✅, `apps/api` integration 569/569 ✅, `packages/database` integration 74/74 ✅.

## Executive summary

The shipped surface (0001–0023 + the event/guestlist/item/attendee foundation) is **mature, coherent, and security-sound**. **No Critical findings exist in any spec.** Backend authorization is mandatory and workspace/event isolation is enforced server-side everywhere; tokens are HMAC-hashed at rest and never logged; Stripe webhook idempotency is strong; limit-boundary and display-number races are guarded by advisory locks. The recurring issues are a small set of **cross-cutting patterns** (stream-trigger-only outbox durability, authorize-before-editability ordering, message-string error mapping, recompute/usage gaps) and **documentation drift** (stale `apps/api/src/db/...` paths, squashed-migration narratives, spec-status lag). Four features are **unbuilt roadmap** (templates 0031, check-in/issuing 0035, the order layer of 0032, the external portal 0033).

The single most important runtime gap is **outbox durability** (0010 email + 0020 billing): a swallowed post-commit stream publish can strand a committed row with no automatic retry — for security emails (0010) and deactivation-triggered Stripe cancellations (0020, continued charging). The single most important data-migration gap is **0036's empty `0006` backfill** (legacy attendees left with no dates). The single most important policy gap is **0017** (owner confirmed email verification is required, but `login.ts` does not gate on it).

## Implementation completeness overview

| Status | Count | Specs |
|---|---|---|
| Complete | 16 | 0001, 0002, 0004, 0005, 0006, 0007, 0009, 0012, 0013, 0014, 0015, 0016, 0019, 0024, 0027, 0029, 0030 |
| Mostly complete | 9 | 0008, 0010, 0011, 0017, 0021, 0023, 0026, 0028, 0034 |
| Partial | 3 | 0022, 0025, 0032 |
| Missing / not-started | 3 | 0031 (templates), 0033 (portal), 0035 (check-in/issuing) |
| Mostly complete, **Medium/High risk** | — | 0036 (empty backfill) |

(16+9+3+3 = 31 "validated-with-code" + 0018/0020/0022/0036 fold into the above by status; all 35 have a report.)

**Risk levels:** mostly **Low**. **Medium:** 0010, 0011, 0018, 0020, 0022, 0025, 0036. **High (post owner-decision):** 0017 (verification-required policy unenforced). No **Critical**.

**Unbuilt features** are draft specs (no/empty task dirs) with all dependencies available: 0031 templates (build-ready), 0035 check-in (backend build-ready; frontend waits on 0034), 0032 order layer (build-ready), 0033 portal (hard-blocked by 0032). These are roadmap, not regressions.

## Highest-risk gaps (act first)

1. **Outbox has no durability backstop (0010 email — High; 0020 billing — Medium).** Push-only delivery; a swallowed publish strands a committed row (`manualRecoveryRequired` log, no poller fallback). Security emails (invitation/reset/verify) and deactivation Stripe cancellations can silently fail. The domain-event relay was *built but is dormant* (0010 CQ1 — ~500 LOC + a live `domain_events` table with zero runtime producers/consumers).
2. **0017 — email verification is required but unenforced.** Owner-confirmed policy; `login.ts` has no `emailVerifiedAt` gate, the resend UI was removed, and the `requestEmailVerification` mutation is orphaned. A code comment falsely asserts the invariant. (Now a must-fix.)
3. **0036 — `0006_backfill_attendee_dates.sql` is an empty no-op.** Journaled as applied while doing nothing; legacy multi-date attendees retain no `attendee_dates`, degrading date-scoped assignment/reporting.
4. **0013 — workspace activity keyset cursor truncates microseconds**, silently dropping audit rows when ≥2 rows share a millisecond. Undermines the audit feed's purpose.
5. **0018 — OAuth start/callback routes + the 3 callback flows have no integration tests.** The security-critical paths (state replay, cookie-clear-on-failure, no-merge, invitation invariants) are exercised only by single mocked-repo happy-path unit tests.
6. **0011 — password-reset timing side-channel** (account enumeration): unknown emails return after one SELECT; known emails run argon2id + tx + render. (Owner: fix now — mirror login's existing dummy-argon2.)

## Top code-quality problems (cross-cutting)

- **Authorize-before-editability/existence ordering leaks** (info disclosure): `assertEventEditable`/`assertEventExists` run *before* `requireEventPermission` → archived/existence leaked to unauthorized callers. **0025** (3 event-date mutations — Medium), **0026** (`reorderGuestlists` — Low). The correct authorize-first order exists in `update-event`/membership mutations — make it uniform.
- **Error mappers match backend message strings** instead of the stable `ApiError details.code`: **0006**, **0007**, **0009/0023**. A backend copy edit silently degrades the mapping.
- **`mapUniqueViolation` not applied on restore**: **0001** + **0007** `restoreRole` surface a raw 500 instead of `CONFLICT` on a concurrent same-name race.
- **Dead code from filled-in placeholders / forward seams**: **0009** Coming-soon tab scaffolding; **0017** resend UI + orphaned mutation; **0034** `formatRemarkTimestamp` (so the spec's "Today ·" never renders) + residual `note` naming; **0010**/**0011** dead config flags (`MAIL_WORKER_*`, `forgotPasswordCollapseSeconds`); **0010** orphaned domain-event relay.
- **Recompute / usage gaps + hardcoded zeros** (0022, 0032): `over_limit` not recomputed on the first-upgrade webhooks or in-app upgrade; attendee usage (`largestEventAttendees`) and partner-order usage (`largestEventPartnerOrders`) hardcoded to 0; `canSubmitOrder` a no-op stub.
- **Status-transition guards missing**: **0032** assigned-item lifecycle allows any-to-any transitions with no source-status guard + non-idempotent activity (2 Medium bugs in already-landed code); **0036** revoked/declined items wrongly block date removal.

## Top test-coverage problems

- **Resolver-level integration coverage below task plans**: **0026** (no plan-cap / uniqueness-rejection / permission-table / custom-field-lifecycle / activity-row tests), **0025** (no updateEvent description/location + dual-key permission-matrix tests), **0011** (no `packages/database` `password_resets` repo tests + boundary/concurrency/rollback cases), **0036** (no `attendee-dates.repo` test + `dates_updated` metadata).
- **0018** — entire OAuth route/flow integration suite missing (+ `oauth-states` repo single-use test + avatar-import success/size/MIME branches).
- **0004** — `setUserAvatar` has zero coverage (one of three core slots); visibility matrix + JPEG/WebP/SVG/GIF magic-byte fixtures thin.
- **Behavior-pinning drift**: **0029** test asserts internal-assign defaults *pending* (the 0032 pull-forward) — the original 0029 "approved" AC is no longer guarded. **0035** negative-guarantee tests assert the feature is absent and must flip in lockstep when built.
- **Storybook coverage bug**: **0013** `SidebarNav` story uses a non-existent permission key, so the Activity nav item is never exercised.
- No coverage instrumentation repo-wide; coverage is inferred from `.integration.test.ts` presence + Storybook.

## Security concerns

**Overall posture: strong; no auth bypasses or cross-tenant leaks found.** The issues are bounded:
- **Durability (not confidentiality):** the outbox no-fallback gap (0010/0020) — see highest-risk #1.
- **Info-disclosure (Low/Medium):** auth-ordering leaks (0025/0026); password-reset timing enumeration (0011); the event-grant existence oracle (0008, Low, requires invite permission).
- **Contract hygiene (Low):** the invoice cursor is base64-decodable (0020 CQ-1) — owner decided to sign/encrypt it.
- **CSRF (0021):** sound double-submit core; deliberately `report-only`. **Before the enforce flip:** the `/email/unsubscribe` exemption gap (owner: exempt via signed token), dashboard `CSRF_VALIDATION_FAILED` handling, and the integration harness must be addressed.
- **When the order/portal stack is built (0032/0033):** the external unauthenticated portal is the highest-care surface — strict single-order token scoping, fail-closed verification, no enumeration, dedicated rate-limit + origin allowlist, `requireAuth` never satisfiable by a portal token. Make its isolation suite a merge gate.
- **Positive, verified:** workspace isolation everywhere; privilege-escalation + self-lockout + last-owner + owner-target guards (0001/0006/0007/0014); HMAC token hashing + single-use + rotation (0006/0011/0017/0023); Stripe raw-body verify + secret redaction + webhook idempotency (0020); file-upload security (server-side keys, magic-byte MIME, storage_key hidden — 0004).

## Transaction / data-consistency concerns

- **Outbox durability** (0010/0020) — #1 above.
- **0036 empty backfill** — legacy attendees without dates.
- **0013 cursor µs-truncation** — dropped audit rows.
- **0020 out-of-order webhook** — stale subscription-state writes (self-healing; spec-silent → hardening).
- **0032 assigned-item transitions** — no source-status guard / non-idempotent activity.
- **0022 over_limit staleness** — banner not cleared on upgrade paths; nightly job is the only backstop.
- **Positive:** activity writes are co-transactional with state changes throughout; advisory locks serialize contended writes (memberships, event schedule, guestlists, items, display-number, plan limits); soft-delete is honored for product actions.

## Spec / code mismatch summary

Most "differences" are **the spec lagging coherent code** (precedence: code > spec), not bugs:
- **Spec-status drift** — promote: 0024 (ready-for-review → approved/shipped), and reconcile 0025/0028/0029/0036 draft/in-progress/approved statuses with their real state.
- **Squashed migrations** vs the specs' generated-pair narratives (0004/0015/0016/0017/0018/0024) — doc note (0036's empty backfill is the one real exception).
- **Stale `apps/api/src/db/...` paths** in 0001/0012/0016/0017/0018/0019 (schema + repos now live in `packages/database/`).
- **Cross-spec pull-forwards** to document: assigned-item review lifecycle (0032 → into 0029), per-date limits (later slice → into 0027), `attendeeCount`/`audit_visibility` (0029 → onto the 0026 surface), notes→remarks (0034), date-specific attendees (0036).
- **Genuine spec-vs-code defects** (implementation likely wrong, confirmed): 0010 AC10 welcome email unimplemented; 0036 backfill; 0028 item guestlist-targeting UI; 0034 same-day timestamp; 0022 over_limit-on-upgrade + AC15 logs; 0032 order layer.

## Recommended refactor tracks (solve once, not per-spec)

1. **Outbox durability backstop** — one reconciliation sweep (or activate/delete the dormant relay) covering both email (0010) and billing (0020) outboxes, + alerting on `manualRecoveryRequired`/oldest-queued-age.
2. **Authorize-first ordering sweep** — make every event-scoped mutation `requireEventPermission` before `assertEventEditable`/existence (fix 0025 + 0026; audit the rest).
3. **Structured error codes** — replace backend message-string matching in dashboard error mappers with `ApiError details.code` (0006/0007/0009/0023).
4. **Entitlement recompute + usage completeness** — recompute `over_limit` on all plan-key/resource-changing paths; replace hardcoded usage zeros (attendees/partner-orders); emit the AC15 structured logs (0022 + 0032).
5. **Docs sweep + status promotion** — fix stale `apps/api/src/db` paths, squashed-migration notes, cross-spec pull-forward cross-references, and promote lagging spec statuses.
6. **Dead-code cleanup** — remove filled-placeholder scaffolding (0009/0017/0034) and dead config seams (0010/0011); decide the domain-event relay's fate.
7. **Test-coverage uplift** — resolver-level integration + permission-matrix suites where task plans require them (0026/0025/0011/0018/0004/0036).

## Recommended fix order

**1 — Must fix before production** (owner-confirmed policy + confirmed defects):
- 0017 login gating (verification required) + resend path + correct the false-invariant comment.
- 0010 implement the welcome email (owner: required) **and** add the outbox durability backstop; 0020 add the durability sweep + sign the invoice cursor.
- 0022 recompute `over_limit` on all upgrade paths + wire attendee counting + emit structured logs.
- 0011 add timing parity (dummy-argon2) — owner: do now.
- 0036 ship the real backfill as a new `0007` migration; exclude revoked/declined from the date-removal conflict check.
- 0013 make the activity cursor lossless (µs-safe).
- 0025 reorder the 3 event-date mutations to authorize-first; 0032 add the assigned-item source-status guard + idempotency.
- 0019 wire billing/email_change copy in the Notifications tab.
- 0021 (before the enforce flip only): exempt `/email/unsubscribe`, add dashboard `CSRF_VALIDATION_FAILED` handling, thread the harness.

**2 — Should fix soon:** the test-coverage uplift (track 7); 0018 OAuth integration tests; 0004 `setUserAvatar` coverage; the error-code mapping refactor (track 3); 0007 `update-role` `deletedAt` guard; ratify the 0029/0032 product decisions (pending-default, `item.approve` scope, partner role matrix).

**3 — Roadmap (per 2026-06-17 decisions):** **0035 check-in — build the backend now** (frontend after 0034). **0031 templates — deferred.** **0032 order layer + 0033 portal — held;** when built, the portal lives in a new **`apps/external`** app (also briefings + future forms) over **dedicated public REST**. Also: spin up the **dedicated dashboard-CSP** task.

## Quick wins (small, high-value)

- 0013 fix the `SidebarNav` story permission key; 0034 wire `formatRemarkTimestamp` (+ timeZone) — removes dead code and ships the spec's timestamp.
- 0026 `reorderGuestlists` authorize-first; 0001/0007 `mapUniqueViolation` on restore.
- Stale-doc-path sweep; spec-status promotions (esp. 0024 → approved); 0009/0017 dead-code removal; the `note`→`remark` naming sweep (0034/0029).
- 0010 CQ3 null-vs-empty body purge guard; 0032 idempotent assigned-item transitions.

## Larger refactors

- Outbox durability architecture (track 1) + decide the domain-event relay's fate.
- The four feature builds (0031/0035/0032/0033) — each a full vertical slice.
- Entitlement recompute/usage completeness (track 4).
- Test-coverage uplift to the task-plan bar (track 7) + consider coverage instrumentation.

## Specs that should be updated

- **Promote status:** 0024 (→approved/shipped); reconcile 0025/0028/0029 (draft/in-progress despite real code) and 0036 ("approved" overstates — backfill missing).
- **Reconcile to code:** 0010 (provider/worker moved to `@runsheet/email`/worker; Valkey-stream model), 0017 (verification-required policy + login gating), 0025 (v1 vs v2 General decision), 0027 (per-date limits + UI no longer Non-Goals), 0029 (pull-forwards + as-built route), 0034 (Remarks is canonical; drop the stale "Notes" UI-label section), 0021 (debug-level report-only + actual log fields), 0020 (Valkey-stream model, `plans` slug, CSP).
- **Doc-path/migration notes:** 0001/0012/0016/0017/0018/0019 (`packages/database` paths + squashed migrations).
- The `status-audit.md` (2026-05-21) is stale & partial (covered only 0001–0023); this folder supersedes it.

## Owner decisions already captured (this pass)

- **0010** welcome email = **required** (implement). **0017** email verification = **required at sign-in** (login gating must be added). **0011** timing parity = **fix now**. **0012/0011** remove the no-op `signOutOtherSessions` toggle. **0021** `/email/unsubscribe` = exempt via signed token; report-only failures → info-level metric; keep privacy-safe log fields. **0019** wire billing/email_change copy (billing prefs are user-facing). **0020/0022** — where the spec requires it, do it; no MVP exclusions (outbox durability sweep, signed cursor, all over_limit recompute paths, attendee counting, AC15 logs). General rule recorded: **unimplemented spec requirements are must-fix, not MVP cuts** — except genuine cross-spec dependencies (order linkage = 0032; publishEvent = event-mode).

## Resolved decisions (2026-06-17, owner)

All previously-open questions are now decided:

**Attendee / order review model (0029/0032)**
- **Item-assign default is permission-aware:** an assign goes to **approved** when the assigning user holds the approval right (`item.approve`), otherwise it goes to **pending**. (Reconciles 0029's "approved" with the shipped review-first lifecycle.) Update 0029/0032 + the `assignItem` resolver accordingly.
- **Add a strict assigned-item state machine + allocation guard** (pending→approved/declined, approved→revoked, revoked→pending; block over-approval). Fixes 0032 CQ-1.
- **Keep the consolidated `item.approve` key** (no split for MVP).
- **Event Guestlist Manager keeps `item.approve`** (can approve/decline item requests for their guestlists).

**Event settings / partners**
- **Build the v2 Settings → General redesign** (0025): v2 card layout, remove the v1 Status block, inline archived AlertMessage, extract reusable `EventBasics*` for 0028 reuse.
- **Event lifecycle actions stay in the Settings danger zone** (update 0025's spec to match 0028's body + the code; no shell-header menu).
- **Keep the broad partner role matrix** (0030) — reconcile Task-01 + `docs/domains/partners.md`.
- **Single-primary rule = at most one, zero allowed** (0030) — no auto-promote.

**Files / create-UI (0004/0028)**
- **Add the per-item guestlist-targeting control to create-event** (0028) — backend already supports it.
- **Keep the stricter event-image gate** (`event.update` + `event.settings.manage`) and update 0004's spec.
- **Uploader can always delete their own pending/failed file** (0004) — reorder authz; allow deleting uploaded event-images even when the event is archived.

**Data / migrations (0036/0034)**
- **0036 date removal blocks on ACTIVE items only** (exclude revoked/declined) — fixes 0036 CQ-2.
- **Ship the 0036 backfill as a new `0007` migration** (idempotent; do not edit the journaled `0006`).
- **Rename `notes`→`remarks` end-to-end in the dashboard** (0034) — view-model identifiers + URL segment included (full consistency).

**Roadmap / sequencing**
- **0031 Event Templates: deferred** (roadmap; the `briefing_template_id` slot stays an inert forward-seam).
- **0035 Check-in/Issuing: build the BACKEND now** (tables/mutations/permissions/activity/one-active-check-in guard), update the negative-guarantee tests in lockstep; **frontend after 0034**.
- **0032 order layer + 0033 portal: HOLD both for now** (the assigned-item review lifecycle stays the only landed piece).
- **New `apps/external` app** will host the external order portal **and** briefings **and** future public forms when built; **transport = dedicated public REST endpoints on `apps/api`** (token-scoped, isolated from the authenticated GraphQL surface).
- **CSP:** a **dedicated dashboard-CSP follow-up task** owns enabling production CSP (absorbs the 0018 + 0020 AC15 deferrals).

**Smaller decisions (accepted recommendations, 2026-06-17)** — the long-tail open questions; most are "keep the code, update the spec/doc" per the code-as-source-of-truth rule:
- **0002** keep required-with-auto-derive create-workspace slug (update spec to "required, auto-derived").
- **0005** keep the inline root-alert for unknown identity-autosave errors (update AC8); record the URL-preview slug dialog as canonical.
- **0006** keep NOT_FOUND on re-removing an already-removed member (relax the spec's idempotency clause); confirm the broad `OPERATIONAL_EVENT_PERMISSION_KEYS` as the `allEvents` definition (update L150).
- **0007** keep `(createdAt,id)` assignment-list ordering (update spec wording); apply the minimal `update-role` fix (`isNull(deletedAt)` in `updateCustom`'s WHERE).
- **0008** frontend filters stale grants on drawer edit (+ test); `specificEventCount` counts only non-stale; surface invite row-errors at form level; verify the 0001/0006 doc cross-refs landed.
- **0009** render the per-field helper copy (keys exist); unify the avatar limit at **5 MB** (raise the client to match the backend).
- **0013** make the activity cursor lossless regardless of insert cadence; keep inline links (drop whole-row activation from the spec); compute `totalCount` first-page-only.
- **0014** keep the fail-fast Owner-target ordering (update spec); add the transfer-ownership graphcache invalidation.
- **0015** document `deactivateWorkspace.reason` as accepted-and-ignored (no MVP validation).
- **0016** keep the `[en-US,en-GB,nl-NL]` locale allowlist (plan migration only if it shrinks); accept native-`disabled` read-only controls.
- **0018** keep the generic `/oauth-error` landing; keep verified-Google-email → `email_verified_at` (aligns with the 0017 verification decision); keep the split flow-file structure (update docs).
- **0023** drop the cancellation-notification email from the spec; remove the "deactivated-user account" clause; keep the email-change enqueue transactional.
- **0024** confirm the squashed slug migration (note greenfield-squash in the spec).
- **0026** document `attendeeCount`/`audit_visibility` as 0029-owned on the shared types; remove unused `createIfSlugAvailable` (after confirming the 0028 setup path doesn't use it); land the missing resolver-level integration tests.
- **0027** keep per-date limits in the items module (cross-reference + update the stale Non-Goal); DB no-action FK stays the guestlist-removal guard; fix the Task-02 enum doc drift (5 enums + 6 categories).

_Earlier-resolved (Phases 2–6):_ 0010 welcome email = required; 0017 verification required at sign-in (login gating is a must-fix); 0011 timing parity = fix-now; remove the no-op `signOutOtherSessions` toggle (0011/0012); 0021 `/email/unsubscribe` exempt via signed token + report-only→info-metric + keep privacy-safe log fields; 0019 wire billing/email_change copy; and (self-decided per "no MVP exclusions") all 0020/0022 must-fixes (outbox durability sweep, signed invoice cursor, all over_limit recompute paths, attendee counting, AC15 structured logs).
