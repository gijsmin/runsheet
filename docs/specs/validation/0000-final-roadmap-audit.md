# Final Roadmap Audit

> Independent validation pass over [`0000-implementation-roadmap.md`](0000-implementation-roadmap.md)
> and [`0000-implementation-progress.md`](0000-implementation-progress.md), run on branch
> `chore/refactor` on 2026-06-18. This audit **does not implement roadmap work**; it verifies
> whether the completed roadmap is truly complete and records any drift it finds.
>
> **Method:** 10 independent read-only auditors swept every work package (WP-01…WP-28) plus a
> Phase-C drift-string sweep and a Phase-D remnant sweep, returning 86 structured findings with
> `file:line` evidence. Broad checks (`typecheck`, `lint`, `check:source-boundaries`) were run to
> completion. Findings: **78 confirmed · 6 contradicted (all documentation drift) · 2 partial
> (both benign) · 0 uncertain · 0 code contradictions.**

---

## 1. Executive verdict

**Complete with owner-gated items.**

- **Code is production-ready.** Every implementation claim in the progress tracker (WP-01…WP-23,
  WP-28) was independently confirmed against the code and tests on disk. `pnpm typecheck` (16/16),
  `pnpm lint` (15/15), and `pnpm check:source-boundaries` (1583 files) all pass. No code defect,
  regression, missing-authorization, or contract drift was found.
- **The only non-owner-gated gap is documentation drift.** WP-23 (docs sweep) is marked
  **Verified** but is materially **incomplete**: the relay-removal, push+backstop,
  `signOutOtherSessions`, and polymorphic check-in-column facts were reconciled in *some* docs but
  left stale in roughly a dozen others (an authoritative dev doc, a canonical spec, two domain
  docs, the root README, the infra docs/ADR set, a package README, the agent playbook, and a swath
  of inline code comments). This is **doc-only** — it does not affect runtime behaviour and does
  not block merging the code — but the WP-23 status is overstated and a follow-up reconciliation
  pass is warranted.
- **Owner-gated items remain by design** (WP-24/25 Held, WP-26 Deferred, WP-27 Blocked, the CSRF
  enforce flip, and the `domain_events` table DROP). These are correctly out of scope for the
  roadmap's "complete" bar and are documented with reasons.

---

## 2. Package status table

Legend — **Audit result:** `Confirmed` = progress-tracker status verified against code/tests;
`Confirmed (overstated)` = status verified but with a documented caveat; `Held/Deferred/Blocked`
verified with explicit reason.

| WP | Tracker status | Audit result | Evidence (representative) | Remaining action |
|---|---|---|---|---|
| WP-01 Outbox durability backstop | Verified | **Confirmed** | `apps/worker/src/server.ts:115-133` wires both backstop workers; `boundaries.test.ts:96-127` pins relay-banned + backstops-started; relay code deleted (`apps/worker/src/events/` gone, `@runsheet/events` emptied) | Relay-removal docs drift → §4; `domain_events` DROP → §3 |
| WP-02 Email verification at sign-in | Verified | **Confirmed** | `login.ts` rejects `EMAIL_NOT_VERIFIED` after password check; `EMAIL_NOT_VERIFIED`→403 in `http-status.ts`; `routes/_auth/verify-email-required.tsx` exists; OAuth marks-verified branch present | — |
| WP-03 Reset timing parity | Verified | **Confirmed** | `equalizePasswordTiming` in `helpers/password.ts`, awaited on the unknown-account path of `request-password-reset.ts` | `login.ts` unknown-account timing gap remains an open documented follow-up (progress:771) |
| WP-04 Attendee-dates backfill + active-only removal | Verified | **Confirmed** | `assertNoAssignedItemsOnRemovedDates` blocks only `pending`/`approved`; migrations are a single fresh `0000_many_iron_man.sql` baseline (no `0006`/`0007` path) — backfill genuinely obsolete | — |
| WP-05 Entitlement recompute + usage + AC15 logs | Verified | **Confirmed** | `recomputeOverLimit` in created/checkout webhooks + `persist-change`; `countLargestActiveForWorkspace` wired into `limit-usage-read-model.ts` (no hardcoded `largestEventAttendees`); AC15 transition-only logs present | `largestEventPartnerOrders:0` is a deliberate seam for the unshipped partner-orders resource (WP-24), not in WP-05 scope |
| WP-06 Invoice cursor opacity + webhook hardening | Verified | **Confirmed** | `invoice-cursor.ts` uses AES-256-GCM/HKDF from `TOKEN_SECRET` (no recoverable `in_…`); `workspace_billing.last_stripe_event_at` + out-of-order guard; migration `0001_exotic_masked_marvel.sql` | — |
| WP-07 Activity-feed cursor losslessness | Verified | **Confirmed** | full-precision `to_char(… .US)` cursor + `::timestamptz` keyset (shared codec, workspace + target feeds); nullable first-page-only `totalCount`; auth-before-parse; UUID-validated `actorUserIds` | member-feed numeric cursor is a separate documented follow-up |
| WP-08 Remove `signOutOtherSessions` | Verified | **Confirmed** | zero hits in SDL/validation/form/codegen; `change-password.ts` still always-revokes; negative regression test pins removal | Canonical **0012 spec** still describes the flag → §4 |
| WP-09 Authorize-first ordering | Verified | **Confirmed** | `requireEventPermission` (via `requireEventSettingsWritePermission` wrapper) precedes `assertEventEditable` in the 3 date mutations + `reorderGuestlists`; `delete-file.ts` runs uploader-self first | — |
| WP-10 Strict assigned-item state machine | Verified | **Confirmed** | pure `isAllowedAssignedItemTransition`; illegal jumps → `ASSIGNED_ITEM_INVALID_TRANSITION` before any write; no-op writes no activity | Over-approval guard correctly deferred to WP-24 (no allocation model) |
| WP-11 CSRF enforce-flip prerequisites | Verified | **Confirmed** | `/email/unsubscribe` in `EXEMPT_EXACT_PATHS`; info-level report-only metric; `csrf-retry-exchange.ts` retries once; **`CSRF_MODE` still `report-only`** (flip not performed) | CSRF enforce flip is an owner step → §3 |
| WP-12 Invitation grant staleness | Verified | **Confirmed** | `filterNonStaleGrants` builds the replacement payload; `countNonStaleEventGrants` powers `specificEventCount`; invite errors carry `targetGrant` | — |
| WP-13 Welcome email + purge guard | Verified | **Confirmed** | `existsAnyByUser` in memberships repo; `create-workspace.ts` enqueues `system.workspace_ready.v1` first-workspace-only, post-commit; null-check purge guard | — |
| WP-14 Notifications tab copy | Verified | **Confirmed** | `resolveEmailPreferenceCopyKeys` covers all 16 families; dead `listForUserAndTypes` removed; `upsertMany` dedups | Copy-key duplication vs server catalog is a tracked GraphQL-driven follow-up (guarded by a parity test) |
| WP-15 v2 Settings → General | Verified | **Confirmed** | `EventBasicsSection` (presentational, parameterized); `EventStatusSection` deleted; `EventBasicsCreateForm` reuses card; lifecycle in danger zone; `updateEvent` doc selects `description`/`location` | Page-head aggregate save tag is the noted P3 follow-up |
| WP-16 Create-event guestlist targeting | Verified | **Confirmed** | `GuestlistTargetControl` (empty = all) writes `row.guestlistRowIds`; pure `item-row-targeting.ts`; `AppliesToControl` refactored onto it | — |
| WP-17 Remarks rename + timestamp | Verified | **Confirmed** | view-model `notes→remarks` end-to-end; `remarks` canonical segment with `notes` read-only alias; `note_id→remark_id`; `formatRemarkTimestamp(timeZone)` wired into `mapRemarks` (live) | Residual `note` only in the intentional "Internal note" composer; canonical check-in/notes domain docs → §4 |
| WP-18 Permission-aware assign default | Verified | **Confirmed** | `assign-item.ts` defaults approved iff actor holds `item.approve`, else pending; explicit intent wins; `APPROVED` still requires the key | Spec 0029/0032 prose reconciliation folded into WP-23 (see drift) |
| WP-19 0035 check-in backend | Verified | **Confirmed** | `check-ins.ts` partial unique index `WHERE undone_at IS NULL` + **polymorphic** `checked_in_by_actor_type/_id`; enums + additive issuing columns (no `order_id`); 6 mutations; `checkin.*`/`item.issue` keys; 4 activity types; `CheckIn`/`activeCheckIn`/`lifecycleStage` read surface; negative-guarantee tests flipped to positive | Suite name/docstring framing in `attendees-schema.integration.test.ts` cosmetically lags; **domain docs** still prescribe `checked_in_by_user_id` → §4 |
| WP-20 Error-code mapping refactor | Verified | **Confirmed** | member/role/email-change mappers key on `details.code` via `getAppErrorDetailCode`; paired `exposeDetails:true` throws; `ASSIGNED_ITEM_INVALID_TRANSITION` mapped; restoreRole/email-confirm → CONFLICT/`EMAIL_ALREADY_IN_USE`; `updateCustom` `isNull(deletedAt)`; revoke `.catch` | — |
| WP-21 Dead-code sweep | Verified | **Confirmed** | claimed deletions gone (`markDeleted`, `createIfSlugAvailable`, `RouteShellActionButton`, slug-change helper, `mapInviteError`, `isTransferOwnershipVisible`, `OAuthFailureReason` members, `forgotPasswordCollapseSeconds`); forward seams preserved (`putObject`, `googleIdentity` fallback, `CreateEventPayload.slug`, `canSubmitOrder`); physical `domain_events` table retained | Owner-authored `domain_events` DROP pending → §3; stale untracked `packages/events/` build artifacts linger (harmless) |
| WP-22 Test-coverage uplift | Verified | **Confirmed** | new `password-resets.repo.integration.test.ts`, `guestlists.integration` extensions, `set-user-avatar.integration.test.ts`, `google-oauth.integration.test.ts`; `magic-bytes.test.ts` extended; deferrals are specific + reasoned | `magic-bytes.test.ts` was **extended** not newly created — the progress doc says "extended" (accurate); no action |
| WP-23 Docs sweep + status promotion | Verified | **Confirmed (overstated → effectively Partial)** | Spec statuses promoted to shipped (0024–0030/0034–0036), 0031 deferred, 0017 sign-in gating, operating-manual line 45 + `pubsub-migration.md` reconciled | **Incomplete:** residual stale drift in ~12 files + code comments → §4. Recommend re-status to Partial or land a docs follow-up |
| WP-24 Partner orders (0032) | Held | **Held — confirmed** | no `apps/api/src/modules/orders`, no orders/portal tables, no `order_id` columns; dashboard orders surface is a placeholder | Owner build decision → §3 |
| WP-25 External portal (0033) | Held | **Held — confirmed** | no `apps/external` app; no public token-scoped REST portal endpoints | Hard-blocked by WP-24 → §3 |
| WP-26 Event templates (0031) | Deferred | **Deferred — confirmed** | `briefing_template_id` remains an inert forward-seam (no FK write path / no templates module) | Owner defer decision → §3 |
| WP-27 Dashboard CSP | Blocked | **Blocked — confirmed** | `apps/dashboard/public/_headers` has no CSP; API helmet `contentSecurityPolicy:false` (`build-app.ts`); exact owner questions recorded in progress §WP-27 | Owner CSP decisions → §3 |
| WP-28 0035 check-in frontend | Verified | **Confirmed (scope correct)** | item-issuing UI on the allocation matrix (issue / issue-remaining / mark-not-issued) + read-only lifecycle badge + read-only check-in row; **no check-in action UI** (no `checkInAttendee`/`undoAttendeeCheckIn` wired in the dashboard — confirmed absent); 4 activity types have label/icon/formatter; role-editor allowlist includes the keys | — |

---

## 3. Owner-gated items

These require owner action and are correctly **out of scope** for the roadmap's "complete" bar.
None block merging the implemented code.

| Item | State | What is gated | Verified state on `chore/refactor` |
|---|---|---|---|
| **WP-24** Partner orders (0032) | **Held** | Build the order data model + `apps/api/src/modules/orders` + portal-token model. Builds on WP-10's state machine. | Not built (confirmed); only the assigned-item review lifecycle landed. |
| **WP-25** External portal (0033) + `apps/external` | **Held** | New `apps/external` app over token-scoped public REST endpoints. Hard-blocked by WP-24. | Not built (confirmed); no `apps/external`, no public portal transport. |
| **WP-26** Event templates (0031) | **Deferred** | Build the templates feature; close the `briefing_template_id` FK/write path. | Deferred (confirmed); column stays an inert forward-seam. |
| **WP-27** Dashboard CSP | **Blocked** | Four owner questions: (a) canonical prod API + storage/CDN origins (`connect-src`/`img-src`, staging delta); (b) accept `style-src 'unsafe-inline'` vs invest in hashes (static `_headers`, no per-request nonce); (c) Stripe/embedded-iframe origins; (d) report-only→enforce rollout window + report-uri, coordinated with the CSRF flip. | Not enabled (confirmed); helmet `contentSecurityPolicy:false`; exact questions recorded in the progress tracker. |
| **CSRF enforce flip** | **Deferred (prereqs cleared by WP-11)** | Flip `CSRF_MODE` `report-only`→enforce, gated on the production monitoring window + the WP-27 CSP work. | `CSRF_MODE` still `report-only` (confirmed); the three code prerequisites are cleared. |
| **`domain_events` table DROP** | **Pending owner migration** | An owner-authored migration to DROP the physical `domain_events` table. The relay/schema/repo TypeScript is already deleted (WP-01/WP-21). | Table retained in the `0000` baseline; `migrations/**` is write-fenced (the SQL body must come from the owner). |

---

## 4. Stale doc / code drift found

**All drift is documentation/comment-level. The code is correct in every case** — these are stale
descriptions WP-23 did not reconcile. Listed by topic; each is a candidate for a docs-only
follow-up (recommended, non-blocking).

### 4.1 Domain-event relay still described as live (relay code is removed)
The relay implementation, dispatcher, and `publishDomainEvent` are gone (confirmed:
`apps/worker/src/events/` removed, `packages/events` emptied, zero `createDomainEventRelay`
references; `boundaries.test.ts:96-109` still bans the symbols). Stale prose remains in:
- `docs/dev/operating-manual.md:203,206,209,210` — §7 "Async foundations" still presents
  `@runsheet/events` / `publishDomainEvent` / "relay subscribers run inside the claim transaction"
  as live, **self-contradicting its own reconciled line 45**.
- `README.md:74` ("Domain-event relay code remains dormant and inactive"), `README.md:154`
  (`events/  # publishDomainEvent + schemas`).
- `infra/docs/overview.md:24,33`, `infra/docs/operations.md:69`, `infra/docs/pubsub-worker.md:18,58`,
  `infra/docs/cloud-run.md:25`, `infra/docs/cloud-run-deploy-runbook.md:116`, `infra/adr/0008-*:11,30`
  — describe the worker running the relay as an always-on loop.
- `.codex/agents/runsheet-worker-async-implementer.toml:2`, `docs/ai/agents/README.md:39`,
  `shared-agent-playbook.md:160` — still list "domain-event relay" as an owned responsibility.

### 4.2 "push-only" / "no poller fallback" (backstop pollers are now wired)
Both backstop workers are wired (`apps/worker/src/server.ts:115-133`) and behavior-pinned
(`boundaries.test.ts:112-127`). Stale prose remains in:
- `docs/dev/async-jobs-and-events.md:5-12,165-167` — "Pub/Sub push only … the worker runtime no
  longer starts the … polling loops … with no poller fallback" (this is the doc the operating
  manual points to as authoritative).
- `packages/pubsub/README.md:162-167` — "There is no poller fallback … needs manual recovery".
- `docs/refactor-plan/documentation.md:21,41`, `docs/refactor-plan/summary.md:41,58,99` — "push-only"
  (non-canonical planning docs).
- **Inline code comments** asserting "There is no poller fallback":
  `apps/api/.../publish-email-send-requested.ts:14,43`, `.../publish-billing-action-requested.ts:13,35`,
  `apps/worker/src/handlers/email-send-requested.ts:12`, `apps/worker/src/config/billing-outbox.ts:56`,
  `.../webhook/deferred-publishes.ts:9,43`, `.../invite-workspace-member.ts:189`,
  `.../oauth-email-effects.ts:12`, and the cancel/reactivate-subscription helpers. (The
  publish-failure-needs-recovery framing is still partly true for the push path, but the unqualified
  "no poller fallback" is now false — the backstop *is* the automatic fallback.)

### 4.3 `signOutOtherSessions` still live in the canonical 0012 spec
Code is fully clean (WP-08). `docs/specs/0011-…md:145` was reconciled, but
`docs/specs/0012-session-management.md:143,639,687` still describes `signOutOtherSessions` as a
live optional flag (e.g. ":687 — 'does not gate the call'"). 0012 was not swept.

### 4.4 Domain docs still prescribe the pre-polymorphic check-in column
WP-19 shipped polymorphic `checked_in_by_actor_type/_id` (confirmed `check-ins.ts:43-44`; the
canonical spec `0035-…md:210` is reconciled). But the domain docs still list the simple FK:
- `docs/domains/check-in.md:435` — "Check-in Record" suggested fields list `checked_in_by_user_id`
  (this doc is declared canonical for check-in fields).
- `docs/domains/attendees.md:683` — same, and `:680` explicitly defers to `check-in.md` as canonical.

### 4.5 Benign / non-drift (recorded for completeness)
- `attendees-schema.integration.test.ts:23` suite name "negative guarantees" + its docstring lag
  the flipped positive assertions (the assertions themselves are correct).
- The Phase-C strings `does not gate sign-in`, `guestlist targeting not shipped`,
  `v2 General not shipped` have **zero** live hits (only pre-implementation validation-history
  snapshots, which are audit-context).
- Phase-D remnants `forgotPasswordCollapseSeconds`, `listForUserAndTypes`, `signOutOtherSessions`
  are fully removed from code; `formatRemarkTimestamp` and `requestEmailVerification` are confirmed
  **live**; `canSubmitOrder` (+ `largestEventPartnerOrders:0`) is the intended forward-seam stub.

---

## 5. Commands run and results

| Command | Result |
|---|---|
| `git status --short` | clean working tree on `chore/refactor` (no uncommitted code) |
| `pnpm check:source-boundaries` | **OK** — 1583 production source files scanned, exit 0 |
| `pnpm typecheck` | **16/16 packages successful**. The dashboard `gql.tada check` ran clean this pass (1 benign pre-existing tagged-template warning in `urql-client.test.ts`, 0 errors) — the documented **Node-24 `gql.tada` cleanup crash did not reproduce**, so the direct-`tsc` workaround was not needed this run. |
| `pnpm lint` | **15/15 packages successful** (FULL TURBO cache) |
| migrations listing | exactly `0000_many_iron_man.sql`, `0001_exotic_masked_marvel.sql`, `0002_careful_odin.sql` (+ `meta`) — confirms WP-04 single-baseline + WP-06/WP-19 additive migrations |

**Focused/integration suites not re-run, with reason:** the working tree is clean (no backend or
database changes introduced by this audit), and the audit surfaced **no code defect** — only
documentation drift. Per the audit brief, the expensive integration suites were not rerun; the
progress tracker records them green at each WP's completion (api unit 561 / integration 639;
database unit 20 / integration 83; validation 178; dashboard unit ~1485), and nothing in this pass
gives a reason to doubt that state.

---

## 6. Final recommendation

**Ready to merge (code).** Every implemented work package is independently confirmed; the broad
checks are green; no code defect, regression, or contract drift exists. The branch can be merged on
its code merits.

Two non-blocking caveats:

1. **Recommended docs-only follow-up (does not block merge).** WP-23's "Verified" status is
   overstated — the documentation drift in §4 (relay-removed, push+backstop, `signOutOtherSessions`,
   polymorphic check-in columns) was not fully reconciled. This audit **documents** rather than
   fixes it because the fix is non-trivial (≈12 files spanning infra ADRs, a canonical spec, domain
   docs, a README, a package README, the agent playbook, and inline code comments, several needing
   judgement). Suggested: either re-status WP-23 to **Partial** with a tracked follow-up, or land a
   focused docs-reconciliation pass. None of it affects runtime.

2. **Owner decisions required for the gated items (§3)** — WP-24/25 (build), WP-26 (defer stands),
   WP-27 CSP (four questions), the CSRF enforce flip, and the `domain_events` table DROP. These are
   intentional roadmap-scope exclusions, not incomplete work.

**Net:** the roadmap is **complete for everything it scoped to build**, pending the owner-gated
decisions above and a recommended (non-blocking) docs cleanup.
