# Implementation Progress

> Tracks execution of [`0000-implementation-roadmap.md`](0000-implementation-roadmap.md).
> Statuses: **Verified** (code + tests done, relevant checks passed) ·
> **Implemented** (code + tests done, checks pending) · **Partial** (some
> documented part remains) · **Not started** · **Held** / **Deferred**.

## Status overview

| WP | Title | Status | Last updated | Notes |
|---|---|---|---|---|
| WP-01 | Outbox durability backstop | **Verified** | 2026-06-18 | email+billing backstop pollers re-activated (low-freq; push stays primary, idempotent); `/outbox` health signal; relay **decommissioned** (WP-21 removes code+table) |
| WP-02 | Enforce email verification at sign-in | **Verified** | 2026-06-18 | login blocks unverified (`EMAIL_NOT_VERIFIED`); `_app` route-guard bounce + resend screen; OAuth marks verified |
| WP-03 | Password-reset timing parity | **Verified** | 2026-06-17 | dummy-argon2 on the unknown reset path |
| WP-04 | Attendee-dates backfill + active-only date removal | **Verified** | 2026-06-17 | conflict-check + sorted metadata Verified; `0007` backfill obsolete after owner reset migrations to a fresh `0000` baseline (`db:reset`/`db:push`) — no legacy migration path remains |
| WP-05 | Entitlement recompute + usage + AC15 logs | **Verified** | 2026-06-18 | recompute on all plan + attendee paths; real attendee usage (hardcoded `0` dropped); AC15 logs (`limit_rejected` at assert site, `over_limit_entered`/`_cleared` on transitions only). recompute-off-tx remains the P2 follow-up |
| WP-06 | Invoice cursor opacity + webhook hardening | **Verified** | 2026-06-18 | deterministic AES-256-GCM cursor/node-id (raw `in_…` not recoverable, tamper-safe); `last_stripe_event_at` out-of-order guard (migration `0001`) |
| WP-07 | Activity-feed cursor losslessness | **Verified** | 2026-06-17 | µs-lossless cursor (shared codec; target-feed too), first-page-only `totalCount`, auth-before-parse, actorUserIds UUID validation |
| WP-08 | Remove `signOutOtherSessions` toggle | **Verified** | 2026-06-17 | always-revoke behavior kept; codegen run |
| WP-09 | Authorize-first ordering sweep | **Verified** | 2026-06-17 | 3 date mutations + `reorderGuestlists` + `deleteFile` |
| WP-10 | Strict assigned-item state machine | **Verified** | 2026-06-17 | transition guard + idempotent no-op activity; over-approval deferred to WP-24 (no allocation model) |
| WP-11 | CSRF enforce-flip prerequisites | **Verified** | 2026-06-18 | `/email/unsubscribe` exempt; info metric; harness threads `rs_csrf`+`x-csrf-token`; dashboard `csrfRetryExchange` (re-bootstrap + replay once). No enforce flip |
| WP-12 | Invitation event-grant staleness | **Verified** | 2026-06-17 | drawer stale-filter, backend non-stale `specificEventCount`, row-error targeting |
| WP-13 | 0010 email completion / welcome email | **Verified** | 2026-06-18 | first-workspace `system.workspace_ready.v1` (best-effort, in-tx, post-commit publish); `existsAnyByUser`; purge guard null-checks; body-encryption + sensitive-enqueue tests |
| WP-14 | Notifications tab copy wiring | **Verified** | 2026-06-17 | smallest-mapping copy (all 16 families), `upsertMany` dedup, dead `listForUserAndTypes` removed |
| WP-15 | v2 Settings → General redesign | **Verified** | 2026-06-18 | v2 cards, v1 Status block removed, inline archived alert; `EventBasicsSection` now parameterized (`title`/`description`) and reused by the new `EventBasicsCreateForm` (shared card + `SettingsPanelRow` primitives, draft-bound) so basics field rendering is no longer duplicated between Settings and Create; lifecycle stays in danger zone; `updateEvent` field+dual-key tests. **P3 follow-up (not a blocker):** page-head aggregate save tag (DIFF-006) |
| WP-16 | create-event guestlist targeting | **Verified** | 2026-06-18 | per-item `GuestlistTargetControl` (popover multi-select; empty = all guestlists) writes `row.guestlistRowIds`; guestlists threaded page→section→row; pure `item-row-targeting` toggle helper (unit-tested) shared with `AppliesToControl`. Payload builder + backend validation/writes already supported it (no change needed); coverage hardened (exact-subset/order unit + out-of-range guestlist-index integration) |
| WP-17 | Remarks rename + same-day timestamp | **Verified** | 2026-06-18 | full dashboard `notes→remarks` rename (view-model ids, URL segment w/ `notes` alias, hook, helpers, permission const names) + backend sweep (`note_id→remark_id`, JSDoc, mutation locals); same-day timestamp tz already wired; `createdByTitle`-null-when-author-removed test added |
| WP-18 | Ratify permission-aware assign default | **Verified** | 2026-06-17 | `assignItem` default = approved when actor holds `item.approve`, else pending; explicit intent honored |
| WP-19 | 0035 check-in / issuing backend | **Verified** | 2026-06-18 | C1: `check_ins` table + `issue_source`/`issued_by_actor_type` enums + `assigned_items` issuing cols (migration `0002`); repo writes + tests + flipped DB-column guarantee. C2: `checkin.view/perform/undo` + `item.issue` keys + seeded roles + operational list; 4 activity types + wrappers; flipped activity-types + operational-keys tests. Dashboard role-editor allowlist deferred to WP-28 (not required by typegen/tests). C3: `CheckIn` type + `Attendee.activeCheckIn` (checkin.view-gated loader) + derived `Attendee.lifecycleStage` + `AssignedItem.issuedAt/issueSource/issuedBy`; codegen (`CheckIn`→`CheckInParent` mapper); lifecycle-precedence unit + read-surface integration; flipped AssignedItem-SDL guarantee + narrowed the briefing-token guarantee (BRIEFING_PAGE_DOWNLOAD enum is forward-compat); fixed `checkin_staff` per-field perm test (item.view lockstep from C2). C4: 6 mutations (`checkInAttendee`/`undoAttendeeCheckIn`, `issueAssignedItem(s)`/`undoIssueAssignedItem(s)`) — one-active CONFLICT (attendee row lock + partial-unique-index backstop mapped to CONFLICT), Pending/Declined rejection, same-event date boundary, grouped-skip, undo clears `issued_*`, orthogonality both directions, archived rejection, per-mutation permission, workspace isolation, activity + denylist; flipped the AssignedItem-SDL mutation guarantee. Verified: typecheck 17/17, lint 16/16, source-boundaries (1583), api unit 561 + integration 639, validation 178, database unit 20 + integration 83, no codegen drift. Detailed section below. WP-28 frontend now unblocked |
| WP-20 | Error-code mapping refactor | **Verified** | 2026-06-18 | dashboard member/role/email-change mappers keyed on stable `details.code` (paired with `exposeDetails:true` throws); `ASSIGNED_ITEM_INVALID_TRANSITION` mapped; `restoreRole`/email-change-confirm unique violations → `CONFLICT`/`EMAIL_ALREADY_IN_USE`; `updateCustom` `isNull(deletedAt)` guard; revoke-invitation `.catch`. 4 commits |
| WP-21 | Dead-code cleanup sweep | **Verified** | 2026-06-18 | broad per-spec sweep complete. Deleted dead code in 0002/0004/0005/0008/0014/0018/0023/0025/0026/0028 (+ earlier relay/`forgotPasswordCollapseSeconds`); wired owner-mandated 0009 helper copy + unified avatar limit at 5MB. Non-deletion refactors (dedup/type-narrowing/correctness) deferred with reasons. Forward seams preserved: `putObject`, `googleIdentity` null-guard, `CreateEventPayload.slug`, `timezone.unset`, `canSubmitOrder`, physical `domain_events` table. 6 new commits |
| WP-22 | Test-coverage uplift | **Verified** | 2026-06-18 | high-value P1/security gaps landed: 0011 password-reset (repo suite + expiry boundary + reset edges), 0026 guestlist resolver (plan-cap/uniqueness/reorder-negative/archive-restore idempotency), 0004/0018 setUserAvatar flow + magic-byte mime (JPEG/WebP accept, GIF/SVG reject); 0018 OAuth subset (prior). Harness-heavy/lower-value gaps deferred with reasons (OAuth token-exchange HTTP flow, avatar-import fetch-mock, 0026 per-key permission matrix, cookie-clearing assertion). 3 new commits |
| WP-23 | Docs sweep + spec status promotion | **Verified** | 2026-06-18 | reconciled implemented decisions across 0011 (signOutOtherSessions removed), 0021 (WP-11 prereqs cleared), 0029 (remarks keys + permission-aware assign default + check-in→0035), 0034 (remarks canonical), 0035 (polymorphic actor columns + shipped scope), 0036 (backfill obsolete); operating-manual (relay removed, Node-24 gql.tada workaround). Status promotions: 0024/0026/0027/0028/0030/0034/0035/0036→shipped, 0025→shipped (v2 General), 0031→deferred; status-audit superseded banner. Corrected stale investigation claims (0025 v2 + 0028 targeting ARE shipped per WP-15/WP-16). 5 commits |
| WP-24 | Partner orders layer (0032) | **Held** | 2026-06-17 | owner decision; not in scope |
| WP-25 | External order portal (0033) | **Held** | 2026-06-17 | blocked by WP-24 |
| WP-26 | Event templates (0031) | **Deferred** | 2026-06-17 | owner decision; forward-seam stays inert |
| WP-27 | Dashboard CSP | **Blocked** | 2026-06-18 | blocked on owner deployment/security decisions: env-specific prod API + storage/CDN origins (`connect-src`/`img-src`), the inline-script/style `'unsafe-inline'`-vs-hash tradeoff in a static `_headers` file with no per-request nonce, Stripe-embed allowlisting, and the report-only→enforce rollout coordinated with the CSRF enforce flip (WP-11). API helmet runs `contentSecurityPolicy:false`; `docs/dev/auth.md` already says "Tracked separately." Exact questions in the section below |
| WP-28 | 0035 check-in frontend | **Verified** | 2026-06-18 | item-issuing UI (issue / issue-remaining / mark-not-issued on the allocation matrix) + read-only lifecycle badge + read-only check-in display, per spec 0035 scope (**no check-in action UI** — perform/undo stay backend-only for a future dedicated check-in page, owner-confirmed). Role-editor allowlist + the 4 activity types' labels/icons/formatters landed. Detailed section below |

## Completed packages

### WP-23 — Docs sweep + spec status promotion (Verified)

Reconciled docs/specs with implemented code + resolved decisions. Investigation was
adversarially curated — one area agent leaned on the pre-implementation validation files
and produced **factually wrong** claims (0025 v2 General + 0028 guestlist-targeting
"not shipped"); those were rejected because WP-15 and WP-16 are Verified. Each edit was
grounded by reading the file + verifying against the progress tracker/code. Five docs
commits.

- **Auth + attendee specs (commit `51e113e`):** 0011 — `signOutOtherSessions` toggle
  removed end-to-end (SDL, behavior, UI/checklist; always-revoke). 0035 — status
  `draft→shipped`; intro + Decisions reflect WP-19/WP-28; **`check_ins` actor columns
  documented as polymorphic** (`checked_in_by_actor_type`/`_id`, `undone_by_actor_*`),
  not the original `*_by_user_id` FKs. 0034 — visible label is "Remarks" (verified via
  i18n) with `/notes` as a read-only URL alias; status `→shipped`. 0029 — status
  `→shipped`; check-in/issuing Non-Goals now point to 0035 (shipped); `attendee.notes.*`
  → `attendee.remarks.*` (verified key strings); Check-in Staff seeded keys; the
  assigned-item default reconciled to the **permission-aware** rule (approved with
  `item.approve`, else pending; WP-18). 0036 — status `→shipped`; backfill obsolete
  after the owner's fresh `0000` baseline (WP-04).
- **Event + guestlist statuses (commit `c5c3457`):** 0024 `→shipped`; 0025 `→shipped`
  (v2 General redesign live per WP-15, lifecycle in danger zone, page-head Saved tag
  deferred); 0026 `→shipped`; 0027 `→shipped`; 0028 `→shipped` (atomic create +
  guestlist-targeting per WP-16; dead `CreateEventFormState.slug` removed) + added
  `assignmentScope`/`quantityLimitMode` to the `CreateEventSetupItemInput` listing
  (verified against the SDL).
- **Cross-cutting (commit `4aa80fc`):** operating-manual — domain-event relay code
  removed (WP-21) + outbox push+backstop + the Node-24 `gql.tada` cleanup-crash
  workaround note. 0030 `→shipped` (partners module is live; broad role matrix +
  single-primary-allows-zero recorded; distinct from the held 0032 orders). 0031
  `→deferred` (WP-26; `briefing_template_id` stays an inert forward-seam).
  `docs/tasks/status-audit.md` — superseded banner pointing to this tracker (it covered
  only 0001–0023; totals not recomputed — per-spec `## Status` headers are the source of
  truth).
- **0021 closeout (commit `390e4f9`):** the top-level "Remaining gaps" now points to the
  WP-11 update — the integration-harness + unsubscribe-exemption prerequisites are
  cleared; only the production monitoring window (+ WP-27 coordination) gates the flip.
- **No edit needed:** 0017 was already reconciled by WP-02 (sign-in gate documented);
  0016 was already `shipped`; the `pubsub-migration` doc was already reconciled by WP-01.
- **Not chased (minor, low-value):** the 0027 Task-02 doc enum drift (missing `equipment`
  in a task file) — task-doc cosmetic, left for a future pass.

### WP-27 — Dashboard CSP (Blocked on owner decisions)

Inspected per the roadmap. **Not implemented** — a correct production CSP requires owner
deployment/security decisions, so per the WP-27 criteria it is recorded as blocked with
the exact questions. Current state: `apps/dashboard/public/_headers` sets
`X-Frame-Options`/`X-Content-Type-Options`/`Referrer-Policy` but **no CSP**; the API
`@fastify/helmet` runs `contentSecurityPolicy:false` (`build-app.ts:46`); `docs/dev/auth.md`
already says "No CSP … Tracked separately."

Why it is blocked (not independent/low-risk):

1. **Env-specific origins.** `connect-src` must list the production API origin(s)
   (`VITE_API_URL` differs per deploy) and `img-src` the storage/CDN origin that serves
   avatar/logo signed URLs. The static `_headers` file ships one policy for all deploys,
   so the origin set must be decided (or the build templated per-env).
2. **Inline script/style policy.** A static `_headers` file cannot emit per-request
   nonces, so inline scripts/styles force `'unsafe-inline'` (a security tradeoff) unless
   hashes are maintained — an owner policy call.
3. **Third-party embeds.** Whether Stripe.js / billing embeds need
   `script-src`/`frame-src`/`connect-src` allowlisting depends on the checkout
   integration shape.
4. **Rollout.** The roadmap stages CSP via report-only and ties the enforce step to the
   CSRF enforce-flip monitoring window (WP-11) — an owner-coordinated rollout with a
   report endpoint.

Exact owner questions to unblock: (a) the canonical production API + storage/CDN origins
(and whether staging differs); (b) accept `style-src 'unsafe-inline'` or invest in
hashing; (c) the Stripe/embedded-iframe origins, if any; (d) the report-only→enforce
rollout window + report-uri, coordinated with the CSRF flip and the helmet API surface.
No code changed.

### WP-22 — Test-coverage uplift (Verified)

Coverage was mapped per target (existing vs missing + feasibility), then the
high-value P1/security gaps that fit existing patterns were implemented. All
additions are **test-only** (no production code changed), so other suites are
unaffected. Three `test(...)` commits.

- **0011 password reset/change (commit `ff9d2fd`):** new
  `password-resets.repo.integration.test.ts` (11 cases) — create/find/supersede/
  markUsed across valid/expired/used/superseded, the single-use atomicity
  (sequential double-consume returns null), the duplicate-hash + one-active
  partial-unique-index + used-or-superseded check constraints, and the
  `lockUserResetRows` FOR UPDATE smoke. Added the `expiresAt == now` strict-expiry
  boundary to `password-reset-token.test.ts`. Added two `resetPassword` edges to
  `password-reset.integration.test.ts` — identical-new-password and missing-
  password-identity both reject and **leave the token unconsumed** (transaction
  rollback).
- **0026 guestlist resolver integration (commit `69c6a27`):** extended
  `guestlists.integration.test.ts` (+5) — plan-cap (`PLAN_LIMIT_EXCEEDED` past the
  Free 2-per-event limit), per-event name uniqueness (`CONFLICT` within an event,
  allowed across events), explicit duplicate slug (`SLUG_TAKEN`), reorder-negative
  (duplicate + unknown ids → `INVALID_INPUT`), and archive/restore idempotency
  (repeat calls are no-ops and write exactly one activity row each).
- **0004 / 0018 files + avatar (commit `be900ed`):** new
  `set-user-avatar.integration.test.ts` (6) — link, replace-unlinks-previous,
  unlink (null), cross-user `FORBIDDEN`, pending `FILE_NOT_UPLOADED`, deleted
  `FILE_ALREADY_DELETED`. Added `jpegBytes`/`webpBytes`/`gifBytes`/`svgBytes`
  fixtures and extended `magic-bytes.test.ts` (JPEG/WebP accepted; GIF/SVG and
  unknown bytes rejected with `FILE_UPLOAD_FAILED`).
- **Already covered (verified during the survey, no action):** 0036 attendee-dates
  edge + `dates_updated` metadata; restoreRole name-conflict CONFLICT; dashboard
  auth-route unauth→/login + index-redirect branches; createEvent plan-limit;
  derived-slug collision exhaustion.
- **Deferred (with reasons):** the OAuth callback token-exchange HTTP flow and
  avatar-import success/size/timeout/storage-failure both need a DI seam or
  fetch/stream/`AbortSignal` mocking the integration harness does not use (the
  security-critical OAuth start/callback negatives + SSRF/host/redirect avatar
  paths and the flow unit tests are already covered); the **0026 per-key**
  permission matrix (event member holding a role but lacking one key) needs a
  custom-event-role harness — cross-workspace `FORBIDDEN` already covers create +
  reorder and every mutation routes through the same `requireEventPermission`;
  cookie-clearing assertions and `requestPasswordReset` enqueue-failure rollback
  need HTTP-level (`app.inject`) / error-injection harnesses (the GraphQL
  `postGraphQL` abstraction hides `Set-Cookie`; enqueue-failure overlaps existing
  `security-email` vi.mock coverage). 0012 city/country capture, 0023 activity-
  absence/old-email-reset, and the residual 0027/0028 items are practical but
  lower-value and left for a future focused pass to keep this WP bounded.
- **Commands:** `password-resets.repo.integration` (11) · `password-reset-token`
  unit (5) · `password-reset.integration` (17) · `guestlists.integration` (13) ·
  `set-user-avatar.integration` (6) · `magic-bytes` unit (6) · `pnpm --filter
  @runsheet/api typecheck` (exit 0) · `pnpm lint` (15/15) ·
  `check:source-boundaries` (1583). Disposable PG on `:55432`. Commits `ff9d2fd`,
  `69c6a27`, `be900ed`; pushed to `chore/refactor`.

### WP-21 — Dead-code cleanup sweep (Verified)

The broad per-spec sweep is complete. Each candidate (0002/0004/0005/0008/0009/
0014/0018/0023/0024/0025/0026/0028) was investigated with repo-wide consumer
searches and given a binary decision: delete (dead, no live consumer) or
preserve/defer (forward seam, type-required, or non-deletion refactor).

**Deleted this batch (dead code, evidence-confirmed):**

- **0018 — `OAuthFailureReason` members `disabled` + `unexpected`** (commit
  `3f61ef0`): `failOAuth` is only ever called with the 10 real reasons; the
  OAuth-unavailable path uses a separate `"unavailable"|"failed"` reason in
  `redirects.ts`. Type-only removal.
- **0023 — redundant `isNotNull(requestedIp)`** (commit `3f61ef0`): in
  `email-change-requests.repo` `countCreatedForIpSince`; the `eq(requestedIp)`
  filter already implies non-null, so the query is unchanged. Dropped the now-unused
  `isNotNull` import.
- **0004 — `FilesRepository.markDeleted`** (commit `5418179`): zero callers;
  `delete-file` uses `markDeletedIfUnreferenced` (adds the FK-reference guard).
- **0026 — guestlists `createIfSlugAvailable`** (commit `5418179`): zero callers;
  only the events and workspaces repos use their own slug-conflict inserts.
- **0002 — `RouteShellAction` seam** (commit `1e2d425`): the `RouteShellActionButton`
  always returned `null` and no route ever set `actions` (primary actions use the
  `slots` mechanism). Removed the type, the `RouteShellConfig`/`ResolvedRouteShell`
  fields, the resolver line, and the topbar map.
- **0005 — `shouldOpenWorkspaceSlugChangeDialog`** + its test (commit `1e2d425`):
  superseded by the `requiresConfirmation` gating in `useWorkspaceSettingsForm`.
- **0008 — `mapInviteError` back-compat wrapper** + its test block (commit
  `1e2d425`): all call sites use `classifyInviteError`.
- **0014 — `isTransferOwnershipVisible`** + its type + test (commit `1e2d425`);
  orphan `members.drawer.{actions,expires,invitationNoActivity}` i18n keys (commit
  `60c173a`).
- **0028 — dead `CreateEventFormState.slug`** form state (commit `1e2d425`): no UI
  control ever set it. Kept `CreateEventPayload.slug` (mirrors the optional
  `CreateEventInput.slug` API field).
- **0025 — orphan `events.settings.general.status.{title,statusLabel}`** i18n keys
  (commit `60c173a`): the `EventStatusSection` that read them was deleted by WP-15;
  kept `status.archivedNotice` (still used by `event-basics-section`).

**Wired this batch (owner-mandated, not deletions):**

- **0009 — render profile field helper copy** (commit `12945c0`, Notes #9 / DIFF-5):
  `profile.{firstName,lastName,language,timezone}.helper` now render as
  `FieldDescription` under their fields (aria-describedby wired, mirroring the
  `password-tab` pattern).
- **0009 — unify avatar size limit at 5MB** (commit `c563fad`, resolved decision):
  client `AVATAR_MAX_BYTES` raised 4MB→5MB to match the backend `FILE_MAX_BYTES`;
  helper copy + boundary test updated.

**Preserved (not dead / forward seam / type-required):**

- **0018 `User.googleIdentity` email fallback** — `auth_identities.email` is a
  NULLABLE column, so `identity.email ?? ctx.user.email` is type-required (the
  GraphQL field is `email: String!`). Removing it would fail typecheck. NOT dead.
- **0004 `putObject`** — intentional forward seam (spec 0004 L581: server-side
  uploads for future report exports) and currently used by `avatar-import`. Keep.
- **0028 `CreateEventPayload.slug`** — mirrors the optional `CreateEventInput.slug`
  API input; kept as the API-contract seam (no current UI setter).
- **0009 `profile.timezone.unset` ("Not set")** — Notes #9 says do not prune; no
  current render site exists, so kept as a reserved label.
- **`canSubmitOrder`**, the physical `domain_events` table (owner-authored DROP),
  and the held/deferred order/portal/template seams — unchanged.

**Deferred (non-deletion refactors — out of strict dead-code scope, with reasons):**
dual `workspaceBySlug` fetch + hand-typed event query vars (0002, caching/type
refactor); storage TTL/maxBytes/`metadataFromHeaders` dedup + `File.storageKey`
serialization guard + `useFileUpload` state machine (0004); `WorkspaceSettingsRecord`
cast→`IdentityWorkspace`, fragment over-fetch slim, reserved-slug validation
unification (0005); `dedupeGrants` shared helper + enumeration-oracle reorder (0008);
`LanguageField` enum-driven `onValueChange` + `useProfileForm` partial-success
(0009); avatar failure-reason coarse enum (0018); distinct dev token secrets +
action-token regex dedup + token-collision retry dedup (0023); `eventSlugForAttempt`
visibility + `slug.ts` dedup (0024); no-content update diff + `code_prefix` suffix
space + dense-ordering `sort_order` + reorder-flow dedup (0026); `quantityLimitMode`
ternary extraction + `events/new` route guard (0028). Each is a behavior/structure
refactor, not a removal; deferring keeps the sweep behavior-preserving (operating
rule #5).

**Already-resolved (verified, no action):** coming-soon scaffolding never existed in
code (0009); post-transfer graphcache invalidation shipped in 0014; malformed
cancel-token short-circuit already implemented (0023). Earlier WPs resolved
`listForUserAndTypes` (WP-14), `signOutOtherSessions` (WP-08),
`requestEmailVerification` (LIVE via WP-02), `formatRemarkTimestamp` (LIVE via WP-17).

**Commands (this batch):** dashboard focused unit (5 files / 46: route-shell,
workspace-settings-autosave, invite-error-map, transfer-ownership,
create-event-payload) + avatar-file-validation (18) · database unit (20) · i18n
unit (3) · `pnpm typecheck` (16/16; dashboard via direct `tsc` app+tools — the
documented gql.tada Node-24 `check:gql` cleanup crash worked around) · `pnpm lint`
(15/15) · `check:source-boundaries` (1583). The `isNotNull` removal is a provable
query no-op, so no integration run was needed. Commits `3f61ef0`, `5418179`,
`1e2d425`, `60c173a`, `c563fad`, `12945c0`; pushed to `chore/refactor`.

### WP-21 first batch — relay + collapse config (recap)

- **Domain-event relay decommissioned (commit `29f0a7e`):** WP-01 decided the
  dormant `domain_events` relay is removed, not activated. Verified zero live
  consumers (only the worker `events/` dir imported `@runsheet/events`), then
  deleted: `apps/worker/src/events/{relay,dispatcher,relay.test}.ts` + the
  worker's `@runsheet/events` dep; the whole `@runsheet/events` package
  (`publish-domain-event` + schemas/types/constants); the `packages/database`
  `domain_events` schema + repo + repo integration test + their barrel exports
  (`schema/index`, `repositories/index`, `Repositories.domainEvents`). `pnpm
  install` synced the lockfile (`@runsheet/events` entries pruned).
  - **Kept on purpose:** the `domain_events` DB table (its `DROP` is an
    owner-authored migration — `migrations/**` is write-fenced); the `db.ts`
    test `TRUNCATE domain_events` (raw SQL, table still exists, always empty
    now); and the `boundaries.test.ts` guard banning
    `createDomainEventRelay`/`buildDispatcher` from the worker runtime (asserts
    `server.ts` source text, so it survives the deletion and still proves the
    relay is never re-wired).
- **Dead `forgotPasswordCollapseSeconds` removed (commit `20669db`):**
  `MAIL_FORGOT_PASSWORD_COLLAPSE_SECONDS` + the email-module
  `forgotPasswordCollapseSeconds` config field were defined/re-exported/assigned
  but never read. Removed the constant, its two re-exports
  (`@runsheet/email` index + worker index), the config type field + assignment,
  and the test fixture.
- **Out of scope (write-fenced):** the physical `domain_events` table `DROP`
  migration — owner-authored only (the broad sweep above keeps the table).
- **Commands (first batch):** api unit (108 / 562) · database unit (20) +
  integration (14 / 77, disposable PG `:55432`) · worker unit (6 / 31,
  `boundaries` guard green) · email unit (9 / 135) · `tsc`
  database/api/worker/billing/email (pass) · `pnpm lint` (16/16) ·
  `check:source-boundaries` (1583). Commits `29f0a7e`, `20669db`.

### WP-20 — Error-code mapping refactor + correctness fixes (Verified)

Phase 4 maintenance. Four `refactor`/`fix` commits, all surgical.

- **A — dashboard mappers keyed on `details.code` (commit `bc6d0ef`):** the
  member (`member-error-map.ts`), role (`role-error-map.ts`), and email-change
  (`account-error-map.ts` `mapRequestEmailChangeError`) mappers no longer match
  backend message strings. They key on the stable `ApiError.details.code` via a
  new shared `getAppErrorDetailCode` helper (`apps/dashboard/src/lib/app-error.ts`).
  **The load-bearing seam:** `extensions.details` is masked in production unless
  the throw sets `exposeDetails:true` ([graphql-error.ts:12](apps/api/src/core/errors/graphql-error.ts)),
  so this is a **paired** change — each refactored throw now carries a stable
  sub-code + `exposeDetails:true`: `LAST_OWNER_PROTECTED` (last-owner.ts),
  `OWNER_TARGET_PROTECTED` (owner-target.ts), `SELF_TRANSFER_TARGET` /
  `TARGET_ALREADY_OWNER` (transfer-workspace-ownership.ts), `ROLE_IS_SYSTEM`
  (update/restore/delete-role.ts + update-role-permissions.ts ×2),
  `EMAIL_UNCHANGED` (request-email-change.ts), and the existing permission
  validation codes (`permissions.ts` `assertValidPermissionSet` — just flipped
  `exposeDetails:true`). Also folded in the deferred `ASSIGNED_ITEM_INVALID_TRANSITION`
  branch in `assigned-items-errors.ts` (top-level `ErrorCode`, no details needed;
  new `attendees.items.errors.invalidTransition` copy) — closes the WP-10
  follow-up. `invite-error-map.ts` (0008/WP-12) and the already-code-keyed
  `mapEventAccessError`/assigned-item happy paths were intentionally left.
- **B — restoreRole CONFLICT (commit `26c47ba`):** `restoreRole` wrapped its tx
  without unique-violation handling, so a concurrent same-name create/restore
  racing the partial unique index surfaced as a raw 500. Now mapped to `CONFLICT`
  via `mapUniqueViolation` (mirrors `create-role.ts`).
- **B — email-change confirm conflict (commit `886308c`):** `confirmEmailChange`'s
  in-tx `findByEmail` guard is not race-safe; a confirm-time 23505 on
  `users_email_idx` / `auth_identities_provider_account_idx` surfaced as a raw
  500. Now mapped to `EMAIL_ALREADY_IN_USE` (path `token`) by wrapping the tx
  promise in `.catch(mapUniqueViolation … ?? err)`; the tx rolls back so the
  request row stays unconsumed.
- **C — soft-deleted role update guard (commit `26c47ba`):** `roles.updateCustom`
  omitted `isNull(deletedAt)` from its WHERE, so a direct/racing caller could
  edit a soft-deleted role. Added the guard (matches `updatePermissions`); the
  resolver already rejects deleted roles, so this is repo-layer defense-in-depth.
- **D — revoke-invitation `.catch` (commit `35551bb`):** the revoke confirm
  handler chained only `.then` on a promise that rejects on failure, leaving an
  unhandled rejection and a stuck dialog. Added a `.catch` mirroring the in-file
  resend path (toast + inline error, dialog stays open) + a pure code-keyed
  `mapRevokeInvitationError` helper.
- **Tests added/updated:** dashboard mapper unit tests rewritten to assert on
  `details.code` (drift-proof — message text no longer referenced):
  `member-error-map.test.ts`, `workspace-ownership-error-map.test.ts`,
  `role-error-map.test.ts`, `account-error-map.test.ts`,
  `assigned-items-errors.test.ts`, `app-error.test.ts` (new
  `getAppErrorDetailCode` block), `invite-error-map.test.ts` (new
  `mapRevokeInvitationError` block). Backend: `owner-target.test.ts` +
  `permissions.test.ts` assert `exposeDetails:true` + `details.code` on the pure
  throws; new `expectGraphQLErrorDetailCode` test helper asserts the sub-codes
  reach the client envelope under `isDev=false` (`ownership-flows`,
  roles `resolvers`, `email-change` integration). New backend correctness tests:
  restoreRole CONFLICT (pre-check + spied race backstop), `updateCustom` repo
  guard, confirm-time email race → `EMAIL_ALREADY_IN_USE`.
- **Revoke test note:** per `apps/dashboard/CLAUDE.md` (no `*.test.tsx`/RTL), the
  revoke fix is covered by the pure `mapRevokeInvitationError` unit test + the
  `.catch` mechanically mirroring the already-shipped resend path; no component
  test added (matches the resend path's own coverage model).
- **Commands:** dashboard unit (216 files / 1493) · api unit (108 / 562) ·
  database unit (20) · api integration `ownership-flows`+`roles`+`email-change`
  (3 files / 69, incl. 5 new cases, disposable PG `:55432`) · `tsc` api +
  database + i18n (pass); dashboard via direct `tsc` (app+tools) — `check:gql`
  still hits the documented gql.tada Node 24 cleanup crash *after* validating, so
  `tsc` is the workaround; no SDL change ⇒ no codegen/`graphql-env.d.ts` drift ·
  `pnpm lint` (16/16) · `check:source-boundaries` (1585). Commits `bc6d0ef`,
  `26c47ba`, `886308c`, `35551bb`; pushed to `chore/refactor`.

### WP-28 — 0035 check-in & item-issuing frontend (Verified)

The dashboard frontend for spec 0035, consuming the WP-19 backend. Three
`feat` commits + this docs commit, all dashboard/i18n-only (**no backend
changes** — WP-19's read surface, mutations, permissions, and activity types
were already in place; `apps/api`, schema, and `graphql-env.d.ts` are untouched).

- **Scope (owner-confirmed, spec-aligned):** item-issuing UI + a read-only
  derived lifecycle badge + a read-only check-in display. **No check-in action
  UI** (perform/undo) on the attendee page — those mutations stay backend-only
  for a future dedicated check-in page, exactly as spec 0035's scope-split and
  roadmap WP-28 require. The phase brief's "Section B check-in actions" diverged
  from the resolved spec; confirmed to follow the spec and not reopen it.
- **Stale-spec note (followed code, per source-of-truth precedence):** spec
  0035's UI Notes name `attendee-assigned-item-row.tsx` /
  `attendee-assigned-item-expanded-editor.tsx`, which no longer exist. The live
  attendee-detail items UI is the **allocation-matrix** family
  (`components/item-assignment/{item-assignment-table,allocation-cell-popover}`,
  `components/attendee-detail-page/{attendee-assigned-items-section,attendee-items-matrix-row-menu}`,
  grouper `lib/attendee-detail-items.ts`); issuing affordances were built there.
- **C1 — permission + activity metadata (commit `3f605c9`):** added
  `checkin.view/perform/undo` + `item.issue` to the event-role permission
  allowlist (`scope-aware-key-filter.ts`); added the 4 WP-19 activity types to
  the dashboard display (`activity-type-display.ts` label+icon switches — all
  icons already existed) and the attendee activity formatters
  (`activity-format/attendees.ts`): `assigned_item.issued`/`issue_undone` reuse
  the assigned-item snapshot label; `checkin.performed`/`undone` name the
  attendee (like approve/decline). Generic `getSafeAppErrorMessageKey` /
  `mapAssignedItemMutationErrorKey` cover the issuing errors — no new error-map
  entries needed (so none added). Permission-copy/i18n catalog entries
  intentionally **not** added: that copy map is partial (guestlists/billing/
  partners already render via raw-key fallback), so adding checkin copy would be
  inconsistent scope creep beyond the allowlist the brief + WP-19 follow-up named.
- **C2 — read model + lifecycle badge + read-only check-in (commit `f4b4fc5`):**
  fragments fetch `Attendee.lifecycleStage` + `activeCheckIn{…}` and
  `AssignedItem.issuedAt/issueSource/issuedBy`. The header `StatusBadge` + the
  summary status row now derive from the server-computed `lifecycleStage` (new
  pure `attendee-lifecycle-stage.ts` tone+label helper; added the `checked-in`
  tone to `STATUS_BADGE_TONE` + `STATUS_DOT`; `StatusCircle` already had it). A
  read-only **Check-in** summary row (time + actor) is gated by `checkin.view`
  and **fail-closed** (hidden when the viewer lacks the key, matching the backend
  nulling `activeCheckIn`). No codegen run — the schema env already carried the
  WP-19 types (verified), so only operation selections were added (typed at the
  gql.tada TS layer).
- **C3 — item-issuing actions (commit `b184595`):** the grouper exposes per-copy
  `issuedAt` + `issued`/`issuable` counts (optional on the shape, populated by
  the grouper; pure `isAssignedItemCopyIssued`/`Issuable` predicates +
  `issuable/issuedIdsForGroup` helpers). New `IssueAssignedItems` /
  `UndoIssueAssignedItems` plural mutations + api hook;
  `AttendeeDetailItemEditing` gains `canIssue` + `onIssueRecords` /
  `onUndoIssueRecords` (the cell popover passes its own issuable/issued copies,
  the row menu passes the group's issuable ids → "issue remaining"). The cell
  popover renders an **Issue** button (brand tone), a **Mark-not-issued** button
  behind a destructive `ConfirmDialog` (per spec — reversible, logged, never
  deletes the row), and an **Issued** breakdown row; the matrix row menu gains
  **Issue remaining**. Gating + per-cell/group busy keys mirror
  approve/decline/revoke; `item.issue` gates both directions. The frontend never
  re-implements the state machine — it computes id sets and the backend re-checks.
- **Tests/stories:** `scope-aware-key-filter` (4 keys + focused assertion);
  `activity-type-display` + `activity-format/attendees` + `activity-feed`
  (4 types: labels/icons/formatters/exhaustiveness) + 4 `ActivityRow` stories;
  new `attendee-lifecycle-stage.test`; `attendee-detail-view-model.test`
  (lifecycle badge from `lifecycleStage`, check-in row shown/hidden/value);
  `attendees/lib/permissions.test` (`checkin.view`, `item.issue`);
  `attendee-detail-items.test` (issued/issuable counts + summary) +
  `attendee-detail-item-edit.test` (`canIssueRemaining`, issuable/issued group
  helpers); `attendee-detail-page` stories `CheckedIn`, `ItemIssuing`
  (issue+undo+issued breakdown, interaction), `ItemIssuingNoPermission`;
  `item-assignment-table` popover stories pass the issuing props.
- **Files:** `apps/dashboard/src/lib/permissions.ts`;
  `apps/dashboard/src/graphql/{fragments/attendee-detail.ts,fragments/assigned-item.ts,mutations/assigned-item-issuing.ts (new)}`;
  `apps/dashboard/src/modules/activity/lib/{activity-type-display.ts(+test),activity-format/attendees.ts(+test),activity-feed.test.ts}`
  + `modules/activity/components/ActivityRow.stories.tsx`;
  `apps/dashboard/src/modules/workspaces/roles/lib/scope-aware-key-filter.ts(+test)`;
  `apps/dashboard/src/modules/attendees/{lib/{permissions.ts(+test),attendee-lifecycle-stage.ts (new,+test),attendee-detail-items.ts(+test),attendee-detail-item-edit.ts(+test)},api/{use-assigned-item-mutations.ts,use-attendee-detail-item-actions.ts},components/attendee-detail-page/{attendee-detail-view-model.ts(+test),use-attendee-detail-page-model.ts,attendee-detail-route-page.tsx,attendee-detail-header.tsx,attendee-assigned-items-section.tsx,attendee-items-matrix-row-menu.tsx,sections/summary-section.tsx,attendee-detail-page.stories.tsx},components/item-assignment/{allocation-cell-popover.tsx,item-assignment-table.stories.tsx}}`;
  `packages/i18n/src/locales/en/attendees.ts`.
- **Commands (final sweep):** dashboard unit (216 files / 1485) · storybook
  `ActivityRow` (26) / `attendee-detail-page` (31, incl. `CheckedIn`/`ItemIssuing`/
  `ItemIssuingNoPermission`) / `item-assignment-table` (12) · dashboard `tsc`
  (app + tools, direct — `check:gql` still crashes on cleanup under Node 24, the
  documented WP-02 issue; `tsc` validates the gql.tada operations) · `pnpm lint`
  (16/16) · `pnpm check:source-boundaries` (1585) · `@runsheet/i18n` tsc. No
  schema/env change ⇒ no codegen + no `graphql-env.d.ts` drift; no DB integration
  (backend untouched). Commits `3f605c9`, `f4b4fc5`, `b184595` (+ this docs
  commit); pushed to `chore/refactor`.
- **0035 status:** with WP-19 (backend) + WP-28 (frontend) both Verified, spec
  0035 is **end-to-end complete for its stated scope** (item-issuing UI +
  read-only lifecycle/check-in display). The **check-in action page** (perform/
  undo, search, stations, counts) remains a deliberately separate future spec
  that consumes this backend.

### WP-19 — 0035 check-in & item-issuing backend (Verified)

The full backend slice for spec 0035, shipped backend/API-only (no 0035 frontend
— that is WP-28). Four `feat(checkin)` commits + this docs commit.

- **Persistence (C1, commit `26bbc83`):** new `check_ins` table — `id`,
  `workspace_id`, `event_id`(cascade), `event_date_id`(restrict, nullable),
  `attendee_id`(cascade), `checked_in_at`, polymorphic actor columns
  (`checked_in_by_actor_type`/`_id`, `undone_by_actor_type`/`_id`, no FK),
  `undone_at`, timestamps; **no `deleted_at`** (undo is the only reversal).
  Partial unique index `(attendee_id) WHERE undone_at IS NULL` (one active
  check-in) + workspace/event/date, attendee, and event/checked-in-at indexes.
  New `issue_source` + `issued_by_actor_type` enums; additive nullable
  `assigned_items` issuing columns (`issued_at`, `issued_by_actor_type`,
  `issued_by_actor_id`, `issue_source`) — **no `order_id` / `download_file_id`**.
  Migration `0002_careful_odin.sql` (additive, no backfill; `db:check` clean).
  `check-ins.repo` (create / find-active / undo-active / list-active batch) +
  `assigned-items.repo` issue/undo-issue writes (eligibility-guarded).
  - **Deliberate deviation (recorded):** check-in actor columns are polymorphic
    (`actor_type`/`actor_id`) per the WP-19 task brief, rather than spec 0035's
    `checked_in_by_user_id` FK prose — internally consistent with the issuing
    actor, reusing the `issued_by_actor_type` enum (the brief authorized exactly
    two new enums). A `user`-typed actor resolves to a user at read time.
- **Permissions + activity (C2, commit `631c004`):** new `checkin` permission
  category (`checkin.view/perform/undo`) + `item.issue` in `items`; all four in
  `OPERATIONAL_EVENT_PERMISSION_KEYS`. `item.issue` gates **both** issue and
  undo-issue (Open-Q2). Seeded roles: Event Manager + Check-in Staff get all
  four (Check-in Staff also gains `item.view`); Event Viewer gets `checkin.view`;
  Owner/Admin via the full catalog; Guestlist Manager + Item Assigner get none.
  4 activity types (`checkin.performed`, `checkin.undone`,
  `assigned_item.issued`, `assigned_item.issue_undone`) + attendee-scoped
  wrappers; metadata is denylist-safe.
- **Read surface (C3, commit `e3c2d7d`):** `CheckIn` type; `Attendee.activeCheckIn`
  (active-check-in DataLoader, gated by `checkin.view`); derived
  `Attendee.lifecycleStage` (`PENDING|APPROVED|DECLINED|ISSUED|CHECKED_IN`, pure
  precedence helper); `AssignedItem.issuedAt/issueSource/issuedBy`. Both
  `lifecycleStage` and `activeCheckIn` reflect only the signals the viewer may
  see (check-in → `checkin.view`; issued tally → item read), so neither leaks
  state. `CheckIn`→`CheckInParent` codegen mapper.
- **Mutations (C4, commit `a1b1137`):** `checkInAttendee`, `undoAttendeeCheckIn`,
  `issueAssignedItem(s)`, `undoIssueAssignedItem(s)` — event-scoped auth, single
  transaction + activity. **One active check-in** enforced by an attendee row
  lock + under-lock pre-check (named `CONFLICT`) with the partial unique index as
  the race backstop (a concurrent insert maps to `CONFLICT` via
  `mapUniqueViolation`, never a 500). Pending/Declined rejected; same-event date
  boundary; undo preserves history + idempotent + never clears issued state.
  Single-issue rejects an ineligible row; grouped issue skips ineligible
  (deterministic oldest-first); undo-issue clears `issued_*` and never touches
  `check_ins`; forbidden writes write nothing.
- **Behavior-pinning tests flipped in lockstep:** `attendees-schema.integration`
  (assigned_items DB columns + AssignedItem-SDL issuing fields/mutations now
  asserted present; `download`/`order`/`requestItem` stay absent; the
  briefing-token guarantee narrowed to fields since `BRIEFING_PAGE_DOWNLOAD` is a
  forward-compat enum value), `core/activity/types.test` (drop
  `assigned_item.issued` from deferred + positive assertion for the 4 new types),
  `operational-event-permissions.test` (4 keys added), `permissions.constants`
  + `roles.integration` (checkin matrix + `item.issue`), and the
  `checkin_staff` per-field permission test (`item.view` lockstep from C2).
- **Files:** `packages/database/src/{enums/assigned-items.ts (new), enums/index.ts,
  schema/check-ins.ts (new), schema/assigned-items.ts, schema/index.ts,
  repositories/check-ins.repo.ts (new), repositories/assigned-items.repo.ts,
  repositories/index.ts}` + migration `0002`; `packages/validation/src/{attendees/check-in.ts (new),
  attendees.ts, index.ts, operational-event-permissions.ts(+test)}`;
  `apps/api/{codegen.ts, schema/attendee.schema.graphql, generated/*}`;
  `apps/api/src/core/{activity/types.ts(+test), graphql/loaders/{check-ins.ts (new),index.ts,types.ts},
  permissions/{permissions.constants.ts(+test),roles.constants.ts}}`;
  `apps/api/src/modules/attendees/{activity.ts, fields.ts, mapper.ts, resolvers.ts,
  helpers/{graphql-enums.ts, lifecycle-stage.ts (new,+test), issue-eligibility.ts (new,+test),
  assigned-item-issuing.ts (new)}, mutations/{check-in-attendee,undo-attendee-check-in,
  issue-assigned-item,issue-assigned-items,undo-issue-assigned-item,undo-issue-assigned-items}.ts (new)}`
  + `seed-data/system/roles.integration.test.ts`; `apps/dashboard/graphql-env.d.ts` (generated).
  Tests added: `check-ins.repo.integration`, `check-in-read-surface.integration`,
  `mutations/{check-in,item-issuing}.integration`, `helpers/{lifecycle-stage,issue-eligibility}.test`.
- **Commands (final sweep):** `pnpm typecheck` (17/17) · `pnpm lint` (16/16) ·
  `pnpm check:source-boundaries` (1583) · `pnpm --filter @runsheet/api codegen:check`
  (no drift) · api unit (561) + integration (66 files / 639) · validation unit (178) ·
  database unit (20) + integration (15 files / 83). Disposable PG on `:55432`
  (`TEST_DATABASE_URL`). Commits `26bbc83`, `631c004`, `e3c2d7d`, `a1b1137` (+ this
  docs commit); pushed to `chore/refactor`.
- **Follow-ups (WP-28, frontend):** add the 4 new keys to the dashboard
  role-permission-editor allowlist (`scope-aware-key-filter.ts`) and the
  activity-display label/icon/formatter for the 4 new activity types — both
  deferred here because neither is required by backend typegen or tests, and the
  phase is backend/API-only. `gql.tada generate-output` crashes on cleanup under
  Node 24 (pre-existing WP-02 issue); `graphql-env.d.ts` is regenerated before the
  crash and validated via `tsc` + `codegen:check`.

### WP-15 — v2 Settings → General redesign (Verified)

- **v2 card layout:** the General view now renders the **Event basics** card + the **Dates** card + the **Danger zone**, dropping the v1 read-only **Status block** (`EventStatusSection` deleted; current status lives on the `0024` shell header) and the standalone archived-banner `<p>`. The archived notice is now an inline `AlertMessage` (warning tone) at the top of the Event basics card.
- **Reusable primitive:** new presentational `EventBasicsSection` (`components/event-basics-section.tsx`) — card header + optional inline archived notice + field rows as `children`, with **no form/commit logic and no `mode` prop**, so the create-event flow can reuse the same card chrome. `EventIdentitySettingsPanel` → renamed `EventBasicsSettingsForm` (the settings wrapper that owns per-field autosave + the slug dialog and renders `EventBasicsSection`).
- **Lifecycle stays in the Settings danger zone** (per roadmap Notes #7, which overrides the 0025 spec's "shell header" language — no shell-header lifecycle menu). `description`/`location` were already in the SDL + identity panel, so no backend/SDL change was needed (the roadmap's "doc selects only {id name}" was already resolved in code — only the **test** doc still did, now fixed).
- **Backend tests (TEST-001/002):** `updateEvent` integration mutation doc extended to return `description`/`location`; added persist, clear-to-null, over-long (>2000 desc / >255 loc) → INVALID_INPUT, `event.updated` activity delta, and the dual-key gate matrix (custom event role with `event.update` but not `event.settings.manage` → FORBIDDEN; event viewer → FORBIDDEN).
- **Deferred extraction — DONE (completion batch, commit `aee9415`):** `EventBasicsSection` is now parameterized (required `title`, optional `description`) instead of hard-coding the Settings copy, and the new `EventBasicsCreateForm` (`create-event/components/event-basics-create-form.tsx`) renders the create-event basics inside the shared `EventBasicsSection` card via the shared `SettingsPanelRow*` primitives (draft-bound, no autosave). This replaces the bespoke `EventCreateBasicsSection`/`BasicsRow` card so the basics field rendering is no longer duplicated between Settings and Create. The autosave `Controller` rows were intentionally **not** merged with the draft rows — forcing one presentational layer over two different commit models (per-field autosave vs buffered draft) would be a broad abstraction with no clear payoff (operating rule #5). Settings autosave, slug dialog, and danger-zone lifecycle are unchanged.
  - Files (completion batch): parameterized `components/event-basics-section.tsx`; `components/event-general-settings/event-basics-settings-form.tsx` (passes `title`); new `create-event/components/event-basics-create-form.tsx` + renamed story `EventBasicsCreateForm.stories.tsx`; deleted `create-event/components/event-create-basics-section.tsx` + its story; `create-event/create-event-page.tsx`.
  - Commands (completion batch): dashboard `tsc` (app+tools, gql.tada CLI cleanup-crash worked around per the WP-02 env note); `EventBasicsCreateForm` + `EventGeneralSettingsView` storybook (8); biome (5 files); `check:source-boundaries` (1573); `pnpm lint` (16/16).
- **Remaining P3 follow-up (not a blocker):**
  - **Page-head aggregate "Saved/Saving" tag** (DIFF-006, P3) — would require lifting the dates `useEventDatesAutosave` status out of `EventDatesSettingsSection`; kept the existing per-card indicators (identity per-field `SettingsAutosaveStatus` + dates card-level `SettingsInlineStatus`).
  - **Owner/Admin read-only open question** — the dual-key gate behavior is test-pinned; fold the spec-text reconciliation into WP-23.
- **First batch — files changed:** new `apps/dashboard/src/modules/events/components/event-basics-section.tsx`; renamed `event-general-settings/event-identity-settings-panel.tsx` → `event-basics-settings-form.tsx`; deleted `event-general-settings/event-status-section.tsx`; `event-general-settings-view.tsx`; `apps/api/src/modules/events/resolvers.integration.test.ts`.
- **First batch — commands:** dashboard events unit (238) · `EventGeneralSettingsView` storybook (5, incl. Archived) · events resolver integration (18, disposable PG `:55432`) · dashboard `tsc` · biome · `check:source-boundaries` (1571). Commits `83fa156` (tests), `586ae71` (v2 UI); pushed to `chore/refactor`.

### WP-16 — create-event per-item guestlist targeting (Verified)

- **Frontend control (the actual gap):** new `GuestlistTargetControl` (`create-event/components/guestlist-target-control.tsx`) — a popover multi-select analogous to the dates `AppliesToControl`. An empty selection means **all guestlists** (label "All guestlists", muted); selecting one or more writes `row.guestlistRowIds` and highlights the comma-joined names. Workspace guestlists are threaded `create-event-page` → `EventCreateItemsSection` → `EventCreateItemRow` → the control; the item row gained a 4th column (actions shift to `md:order-5`). Empty-guestlists state shows "Add a guestlist first." The trigger carries an `aria-label` (`events.create.items.row.guestlistsAriaLabel`).
- **Shared targeting helper (0028 P2):** extracted a pure `create-event/lib/item-row-targeting.ts` — `toggleDateTargeting` (returns `{dateRowIds, appliesToMode}`) and `toggleGuestlistTargeting` (returns `{guestlistRowIds}`). `AppliesToControl` was refactored onto `toggleDateTargeting` (behavior unchanged), and the new control uses `toggleGuestlistTargeting`. Unit-tested (add/remove/order/empty for both).
- **No payload or backend change needed (verified, not assumed):** `create-event-payload.ts` already maps `guestlistRowIds` → positional `guestlistIndices` (drops unknown ids, empty → omitted = all guestlists). The backend already validates `guestlistIndices` (`createEventSetupItemInputSchema`: non-negative ints, ≤250, dedupe, out-of-range → INVALID_INPUT) and writes the exact subset (`setup-rows.ts` `resolveIndexedIds` + `itemGuestlists.replaceForItem`, with a range-check backstop). The "resolver index re-validation backstop" open item resolves to **already present** — no change.
- **i18n:** added `events.create.items.row.guestlistsAriaLabel`, `events.create.items.guestlists.allGuestlists`, and `events.create.items.guestlists.addGuestlistFirst` (en; en-only is the current repo state).
- **Tests added/updated:** new `item-row-targeting.test.ts` (8); `create-event-payload.test.ts` +1 (exact subset → indices in selection order, e.g. `["guest-c","guest-a"]` → `[2,0]`); `resolvers.integration.test.ts` +1 case (out-of-range guestlist index → INVALID_INPUT, mirroring the date case). Existing exact-subset-write + all-guestlists + duplicate-index integration coverage was already present and stays green. New stories: `GuestlistTargetControl.stories.tsx`; `EventCreateItemRow`/`EventCreateItemsSection` stories pass `guestlists` and add a targeted-guestlist variant.
- **Files changed:** new `guestlist-target-control.tsx`, `lib/item-row-targeting.ts`(+test), `GuestlistTargetControl.stories.tsx`; `applies-to-control.tsx`, `event-create-item-row.tsx`, `event-create-items-section.tsx`, `create-event-page.tsx`, `create-event-payload.test.ts`, `EventCreateItemRow.stories.tsx`, `EventCreateItemsSection.stories.tsx`; `packages/i18n/src/locales/en/events.ts`; `apps/api/src/modules/events/resolvers.integration.test.ts`.
- **Commands:** dashboard unit `item-row-targeting`+`create-event-payload` (11) · storybook `GuestlistTargetControl`/`AppliesToControl`/`EventCreateItemRow`/`EventCreateItemsSection` (16) · events resolver integration (18, disposable PG `:55432`) · i18n `tsc` · dashboard `tsc` (app+tools) · biome (13 files) · `check:source-boundaries` (1573) · `pnpm lint` (16/16). Storybook screenshots captured for the items section (guestlist control) + basics create form. Commit `2cde8ab`; pushed to `chore/refactor`.

### WP-17 — Remarks rename completion + same-day timestamp (Verified)

- **Dashboard rename (end-to-end):** the attendee-detail view model dropped the legacy `notes` vocabulary — `Note`→`Remark`, `mapNotes`→`mapRemarks`, `data.notes`→`data.remarks`, `AttendeeDetailNotesEditing`→`AttendeeDetailRemarksEditing`, overview selectors `latestRemarks`/`hasMoreRemarks`/`OVERVIEW_REMARKS_CAP`, and the `use-attendee-remark-action` hook (`createRemark`/`updateRemark`/`deleteRemark`). Components, props (`remarksEditing`, `onAddRemark`, `onViewAllRemarks`), stories, sample data, and unit/route tests follow.
- **URL segment:** the detail tab is now the canonical `remarks` segment (tab id + `SEGMENT_BY_TAB`). The pre-rename `notes` segment is kept as a **documented read-only parse alias** in `TAB_BY_SEGMENT` so links shared before the rename still open the Remarks tab (covered by a backward-compat route test). `{-$tab}` is param-based, so the generated route tree was unchanged.
- **Backend/domain sweep:** `references.ts` (`ResolvedAttendeeRemark.note`→`.remark` + locals/errors), the three remark mutations (`note`→`remark` locals + JSDoc), `mapper.ts`/`fields.ts` JSDoc, `attendee-remarks.repo.ts` JSDoc, and the dashboard permission **const names** (`ATTENDEE_NOTES_*`→`ATTENDEE_REMARKS_*`; the permission key strings were already `attendee.remarks.*`). The legacy activity metadata key `note_id`→`remark_id` (write-only; no reader, so no lockstep consumer; the denylist is value-safety only). Remark test query consts (`ADD_NOTE`→`ADD_REMARK`, etc.) renamed.
- **Timestamp:** `formatRemarkTimestamp` already renders same-day `Today · HH:mm` in the event timezone (WP-17 quick-win); its test covers same-day/other-day/timezone-boundary/custom-label. No further change needed.
- **Intentionally preserved (documented):** the create-attendee **"Internal note"** composer keeps its `note` wording — it is distinct product copy that maps to a remark via `noteToRemarkInput`, and the roadmap scopes WP-17 to the detail-page surface ("avoid broad unrelated attendee refactors").
- **Tests:** new `remarks-and-related.integration.test.ts` case — `createdByTitle` is null once the remark author is no longer an active workspace member (loader is active-only); updated `attendee-routes.test.ts` (canonical `remarks` + `notes` alias), `attendee-detail-overview.test.ts`, `attendee-detail-view-model.test.ts`.
- **Commands:** dashboard attendee unit (404) · `AttendeeDetailPage` storybook (28) · api attendees unit (43) · integration remarks-and-related + attendee-activity + attendees-permissions (26, disposable PG `:55432`) · `tsc` api/database/dashboard · biome (30 changed files) · `check:source-boundaries` (1571). Commit `5d68413`; pushed to `chore/refactor`.

### WP-13 — 0010 email completion / first-workspace welcome email (Verified)

- **Welcome email:** new memberships-repo `existsAnyByUser(userId)` (any-status existence query) detects the user's first workspace. `createWorkspace` checks it **before** inserting the owner membership, then — for the first workspace only — enqueues `system.workspace_ready.v1` inside the same transaction via the shared `enqueueEmail` path and triggers `publishEmailSendRequested` **post-commit** (the WP-01 backstop poller reconciles a missed publish). The enqueue is **best-effort**: a render/insert failure is caught + logged (`workspaces.welcome_email_enqueue_failed`) and never rolls back creation (the template is `best_effort`, configurable — so it also respects the recipient's preference and requires `recipientUserId`). Welcome CTA links to the new workspace's events page; first-name falls back through last name to a neutral greeting. The template + catalog entry were already present (kept).
- **Purge guard (CQ3):** `sendClaimedEmailRow` body-missing guard changed from falsy (`!row.subject || …`) to **null** checks (`row.subject === null || …`) — `purgeDueBodies` writes NULL, so a legitimately empty-string body no longer trips `BODY_PURGED`. `decryptOutboxBody` likewise distinguishes a missing ciphertext part (`=== undefined`, malformed) from a valid empty ciphertext, so encrypt/decrypt is a faithful inverse for an empty body too.
- **Files changed:** `packages/database/src/repositories/workspace-memberships/core.ts` (`existsAnyByUser`); `apps/api/src/modules/workspaces/mutations/create-workspace.ts` (welcome enqueue + post-commit publish); `packages/email/src/worker/tick.ts` (null purge guard); `packages/email/src/outbox/body-encryption.ts` (empty-ciphertext fix).
- **Tests:** `create-workspace.test.ts` (first-workspace enqueues + publishes; second workspace does not; best-effort enqueue failure still commits + warns); `packages/email/src/outbox/body-encryption.test.ts` (round-trip, empty-string round-trip, wrong-key, tamper, malformed, passthrough, nonce-uniqueness — 7); `tick.test.ts` (purged null body → BODY_PURGED no send; empty-string body → sent, not purged); `enqueue.test.ts` (token-URL email persists encrypted, no raw token URL in plaintext columns, decrypts back).
- **Commands:** email unit (135) · api workspaces+email unit (148) · `create-workspace` unit (3) · typecheck api/database/email · biome (8 changed files) · `check:source-boundaries` (1571) · `workspace/resolvers.integration.test.ts` (18, disposable PG `:55432`). Commit `1655928`; pushed to `chore/refactor`.

### WP-01 — Outbox durability backstop (Verified)

- **Relay decision (the WP-01 fate call):** the dormant `domain_events` relay is **decommissioned, not activated**. It relays domain events to Pub/Sub from the `domain_events` table, which has **zero producers and zero consumers**, and never touches `email_outbox` / `billing_action_outbox` — so it cannot serve as the outbox durability backstop. Activating it would be a large, unrelated build. Physical removal (relay code, `events/dispatcher.ts`, `domain_events` schema/repo/relay tests, plus a migration to drop the table) is broad dead-code cleanup that belongs to **WP-21** and needs an owner-authored migration (migrations are write-fenced). `boundaries.test.ts` keeps `createDomainEventRelay`/`buildDispatcher` banned from the worker runtime meanwhile.
- **Backstop (the fix):** the email and billing outbox pollers — already built and tested but deliberately dormant under the stream-trigger-only model — are **re-activated as low-frequency reconciliation backstops**. The Valkey stream trigger stays the primary sub-second path; the backstops (`createEmailWorker` `tickOnce` / `createBillingActionOutboxWorker` `runOutboxOnce`) run at a coarse 60s default and only pick up rows the stream trigger missed (publish failed, or a crash between commit and publish). Claim is `FOR UPDATE SKIP LOCKED`, settle is lease-guarded + idempotent, and billing dispatch carries the row-id Stripe idempotency key (`billing:cancel-at-period-end:${row.id}`) — so a backstop pass cannot double-send an email or double-cancel a subscription the stream path already handled. **Direct worker dispatch (not stream re-publish)** reuses the existing send/dispatch paths with zero delivery-logic duplication and avoids re-hitting the channel that just failed.
- **Gating:** `EMAIL_OUTBOX_BACKSTOP_ENABLED` / `BILLING_OUTBOX_BACKSTOP_ENABLED` (default on outside tests; each requires its push runtime + secrets via the existing `email.enabled` / `billingOutbox.enabled` gate), cadence `EMAIL_OUTBOX_BACKSTOP_POLL_INTERVAL_MS` / `BILLING_OUTBOX_BACKSTOP_POLL_INTERVAL_MS` (default 60s, shared const in `config/outbox-backstop.ts`). Graceful shutdown stops both backstops before closing the DB.
- **Health/alert signal:** new `billing_action_outbox` `health()` repo method (pending / processing / recently-failed / exhausted counts + oldest-pending age) mirroring the email outbox, surfaced with the email stats on a new worker **`/outbox`** endpoint (deliberately kept off the cheap `/health` liveness probe so a stats-query hiccup never flaps liveness). The producer publish-failure path already logs `manualRecoveryRequired=true` as the alert signal.
- **Behavior-pinning test flipped (lockstep):** `boundaries.test.ts` "does not start any recurring outbox/relay poller" → split into "does not start the dormant domain-event relay" (still bans `createDomainEventRelay`/`buildDispatcher`) + "starts the outbox durability backstops" (requires both backstop starts in `server.ts`). The migration doc (`docs/pubsub-migration.md`) prose was reconciled to the Valkey-stream + backstop model.
- **Files changed:** `apps/worker/src/{server.ts, shutdown.ts, health.ts, email/start.ts, billing/start.ts, config/email-worker.ts, config/billing-outbox.ts}` + new `apps/worker/src/config/outbox-backstop.ts`; `packages/database/src/repositories/billing-action-outbox.repo.ts` (`health()`); `docs/pubsub-migration.md`.
- **Tests:** `apps/worker/src/config.test.ts` (backstop defaults: enabled outside tests, independently disableable); `apps/worker/src/boundaries.test.ts` (flip); `apps/worker/src/health.test.ts` (`/outbox` 200/503/404); new `packages/email/src/worker/tick.test.ts` (sweep claims+sends a due queued row #2; sends nothing when nothing is claimable = idempotent #3); `packages/database/src/repositories/billing-action-outbox.repo.integration.test.ts` (`health()` counts + oldest-pending age #7). Producer durability (#1/#4) already covered by `publish-email-send-requested.test.ts` / `publish-billing-action-requested.test.ts` ("swallows publish errors … outbox is durable"); billing sweep (#5/#6) by the existing `worker.test.ts` `runOutboxOnce` cases + `claimDue` (pending/failed-only) repo integration.
- **Commands:** worker unit (38) · email unit (128) · database unit (20) · `billing-action-outbox` integration (13, disposable PG `:55432`) · typecheck worker/email/billing/database · biome (changed files) · `check:source-boundaries` (1571). Commits `d80ce6a` (backstop activation), `608eb97` (health signal), `<this>` (relay decision + docs); pushed to `chore/refactor`.
- **Follow-up (WP-21):** ~~physically remove the relay~~ **DONE** (commit `29f0a7e`): `apps/worker/src/events/*`, the `@runsheet/events` package, and the `domain_events` schema/repo TS are deleted. Still pending: an **owner-authored migration dropping the `domain_events` table** (`migrations/**` is write-fenced).

### WP-05 — Entitlement recompute + usage completeness + AC15 logs (Verified)

- **Recompute on all plan-key paths:** `customer.subscription.created`, `checkout.session.completed`, and the in-app immediate change (`persist-change`) now call `recomputeOverLimit` in-tx right after `syncSubscription`/`syncStripeSubscription`, matching the `subscription.updated` reference. The typical first upgrade clears the over-limit banner immediately instead of waiting for `subscription.updated` or the hourly job. The scheduled (downgrade) branch is intentionally unguarded — it doesn't change the current plan, so its recompute rides the applying webhook.
- **Real attendee usage:** new `attendees.countLargestActiveForWorkspace` repo method (active attendees in the largest non-archived event, mirroring the guestlist usage count — excludes soft-deleted attendees + archived/deleted events) replaces the hardcoded `largestEventAttendees: 0` in the limit-usage read model. `createAttendee` / `deleteAttendee` / `restoreAttendee` recompute in-tx, so the flag **enters** on create and **clears/re-enters** on delete/restore (count-decreasing paths no longer leave stale state). Attendees are a soft limit (no hard create block).
- **AC15 structured logs:** `recomputeOverLimit` reads the prior `over_limit` flag and diffs prev→next, emitting `billing.over_limit_entered` (plan_key + violations) / `billing.over_limit_cleared` (plan_key) **only on a transition** — steady-state recomputes (hourly job) stay quiet. `assertPlanLimitAllowed` emits `billing.limit_rejected` (workspace_id + resource + current + limit) at the assert site before throwing; an optional `{workspaceId}` context is threaded through all 7 call sites (create/restore guestlist, create/restore event, create-event setup-rows, invite-member, accept-invitation). Fields are privacy-safe (resource + counts, no PII).
- **Behavior-pinning:** no flip needed for `read-model.integration.test.ts` — its workspace has 0 attendees, so `largestEventAttendeesUsed` stays 0 under real counting. The unit fakes (`entitlements.test.ts`, `recompute.test.ts`, billing `worker.test.ts`) gained the new `attendees.countLargestActiveForWorkspace` method.
- **Deferred (per roadmap Notes #6):** moving recompute off the webhook/mutation transaction onto the reconciler is the **P2 follow-up**; recompute stays in-tx now (correctness over the perf optimization). `canPublishEvent`→`publishEvent` stays deferred (no publish mutation / event-mode). Held partner-order counting (WP-24) not implemented.
- **Files changed:** `packages/billing/src/over-limit/{recompute,limit-usage-read-model}.ts`; `packages/database/src/repositories/attendees/{read,types}.ts`; `apps/api/src/modules/billing/{webhook/handlers/customer-subscription-created,webhook/handlers/checkout-session-completed,mutations/change-workspace-subscription-plan/persist-change,entitlements/errors}.ts`; `apps/api/src/modules/attendees/mutations/{create,delete,restore}-attendee.ts`; the 7 `assertPlanLimitAllowed` call sites.
- **Tests:** webhook + checkout + in-app `over_limit`-clears-on-upgrade (`stripe-webhook` / `stripe-subscription-management` integration); attendee create→enter / delete→clear / restore→re-enter across the Free 50-attendee boundary (`soft-delete` integration, isolated single-guestlist workspace so attendees are the only crossable limit); `countLargestActiveForWorkspace` repo integration (active / archived-excluded / soft-delete-excluded); attendee-count-contributes-violation + `billing.limit_rejected` unit (`entitlements.test.ts`); AC15 transition-only logs (`recompute.test.ts`, 4 cases). RED watched for each, incl. a neutralize-and-rerun pass for the two log emissions.
- **Commands:** api unit (544) · billing unit (46) · database unit (20) + attendees repo integration (9) · billing integration (56) · attendees integration (109) · plan-limits (11) / guestlists (8) / events+invitations+workspaces (197) integration · typecheck api/billing/database · biome · `check:source-boundaries` (1571). Disposable PG `:55432`. Commits `c381bda` (plan paths), `60dafa0` (attendee usage), `<this>` (AC15 logs); pushed to `chore/refactor`.

### WP-02 — Enforce email verification at sign-in (Verified)

- **Decision:** entry-point gating + frontend route-guard bounce (not a universal resolver gate). Yoga has no per-operation choke point, `requireAuth` cannot allowlist the resend/verify mutations, and the integration harness authenticates via `registerGraphQLUser` (unverified), so a broad resolver gate was infeasible and unnecessary. This matches the roadmap's "blocked/bounced at login" test list. Register still issues a session so the authenticated resend screen works; `link-flow`/new-OAuth/invitation users are created verified.
- **Backend:**
  - `login.ts` rejects a correct-password-but-unverified user with `EMAIL_NOT_VERIFIED` (after the password check, so it never leaks account existence) and issues no session.
  - `oauth/sign-in-flow.ts` existing-identity branch now `markEmailVerifiedIfNull` when the Google claim is verified, so OAuth users are never bounced (`link-flow` already did this for linking; new OAuth/invitation users are created with `email_verified_at = now`).
  - New stable `EMAIL_NOT_VERIFIED` code in `@runsheet/validation` ERROR_CODES + `http-status.ts` → 403.
- **Frontend:**
  - `lib/auth-route-guards.ts` `requireAuthenticatedRoute` redirects an authenticated-but-unverified viewer to `/verify-email-required` (pure; unit-tested).
  - New `routes/_auth/verify-email-required.tsx` (guards verified→dashboard, anon→login) + `VerifyEmailRequiredCard` (+ story) + `use-request-email-verification` hook + `RequestEmailVerificationMutation` doc + `routes.verifyEmailRequired` helper.
  - `form-errors.ts` maps `EMAIL_NOT_VERIFIED` to a warning-toned sign-in alert (`auth.login.emailNotVerified*`).
  - `email-field.tsx` docstring corrected (route guard, not sign-in, enforces the invariant).
  - i18n: `auth.login.emailNotVerified{Title,Body}` + `auth.verifyRequired.*`.
- **Spec:** `docs/specs/0017-email-verification.md` §Non-Goals + intro + Open-Questions updated — sign-in gating is now required (owner decision 2026-06-17).
- **Files changed:** `packages/validation/src/errors.ts`, `apps/api/src/core/errors/http-status.ts`, `apps/api/src/modules/auth/mutations/login.ts`, `apps/api/src/modules/auth/oauth/sign-in-flow.ts`; `apps/dashboard/src/{lib/auth-route-guards.ts,lib/form-errors.ts,lib/routes.ts,graphql/mutations/request-email-verification.ts,modules/auth/api/use-request-email-verification.ts,modules/auth/components/verify-email-required-card.tsx,modules/auth/components/VerifyEmailRequiredCard.stories.tsx,routes/_auth/verify-email-required.tsx,modules/account/components/email-field.tsx}` + `apps/dashboard/src/routeTree.gen.ts` (generated); `packages/i18n/src/locales/en/auth.ts`; `docs/specs/0017-email-verification.md`. Test helper `apps/api/test/helpers/graphql.ts` gained `markEmailVerified`.
- **Tests:** `auth.integration.test.ts` (unverified login → `EMAIL_NOT_VERIFIED` + no cookies; verified login succeeds); `email-verification.integration.test.ts` (per-user resend rate-limit); `oauth/sign-in-flow.test.ts` (mark-verified on legacy unverified identity, no-op when verified); `auth-route-guards.test.ts` (unverified → redirect, verified → context); `form-errors.test.ts` (`EMAIL_NOT_VERIFIED` mapping); `VerifyEmailRequiredCard.stories.tsx`. Five session/reset auth suites updated to mark users verified before login (the gate now blocks unverified login).
- **Commands:** api unit (537) · api integration (596, disposable PG `:55432`) · dashboard unit (1455) · storybook `VerifyEmailRequiredCard` (2) · `tsc` api/validation/i18n/dashboard · lint · `check:source-boundaries` (1569). Dashboard route tree regenerated (`tsr generate`); SDL unchanged so `graphql-env.d.ts` unchanged.
- **Env note:** `gql.tada` CLI 1.9.1 crashes on cleanup under Node v24.13.0 (`t.unref is not a function`), so `check:gql` / `gql.tada generate-output` exit non-zero **after** validating with no GraphQL errors. Worked around by running `tsc` directly (gql.tada types operations at the TS layer). Pre-existing, unrelated to these changes.

### WP-22 (partial) — 0018 Google OAuth route/repo coverage (Verified subset)

- **Scope:** the high-value 0018 OAuth subset called out for this phase (because WP-02 touches OAuth sign-in). The broad WP-22 uplift across other specs remains **Not started**.
- **Added** `apps/api/src/modules/auth/routes/google-oauth.integration.test.ts` (10 tests, `app.inject`):
  - **start:** `intent=sign_in` creates a single-use `oauth_states` row + sets the `rs_oauth_state` cookie (HttpOnly, path-scoped) + 302s to `accounts.google.com`; `intent=link` without a session → `/oauth-error` and no state row; unknown intent → `/oauth-error`; `invitation_accept` with a malformed token → `/oauth-error`.
  - **callback negatives (pre-exchange):** missing code/state, provider `error` param, missing cookie, and state mismatch all 302 to `/oauth-error`; state mismatch also clears the `rs_oauth_state` cookie.
  - **oauth-states single-use:** `consumeByStateHash` succeeds once then returns null on replay; returns null when expired.
- **Documented gap (token-exchange seam):** the full callback happy/flow paths (token exchange → ID-token verify → session issuance; verified-Google-email sets `email_verified_at`; unverified-email/local-account no-bypass) need `exchangeGoogleAuthorizationCode` + `verifyGoogleIdToken` mocked. Those are direct module imports with **no DI seam** in the route, and the integration harness has **no `vi.mock` precedent** (it injects storage/stripe/pubsub instead), so HTTP-level full-flow tests are deferred as the "substantial harness work" the phase brief said to bound. The flow logic itself is unit-covered: `oauth/sign-in-flow.test.ts` (incl. the WP-02 mark-verified branch), `oauth/invitation-accept-flow.test.ts`, `oauth/link-flow.test.ts`, and `oauth/google-token.test.ts` (JWKS-injected via `getKey`). Closing the HTTP-level gap likely means adding a DI seam for the Google client/token verifier (mirroring `createStorage`/`createBillingStripe`) — a follow-up for the full WP-22.

### WP-11 — CSRF enforce-flip prerequisites (Verified)

- **Scope:** prerequisites only — `CSRF_MODE` stays `"report-only"`; the enforce flip is **not** performed (gated on the production monitoring window, blocker 1 in spec 0021's closeout).
- **Backend:** `csrf.ts` adds `/email/unsubscribe` to `EXEMPT_EXACT_PATHS` (authenticated by its own signed token; origin allow-list still applies) and emits a dedicated info-level `auth.csrf_report_only_failure` metric in the report-only branch (privacy-safe fields only) alongside the existing debug line.
- **Test harness (the second enforce blocker):** `registerGraphQLUser` now extracts `rs_csrf`, threads it in the cookie, and returns a matching `x-csrf-token` via `AuthHeaders`, so the authenticated integration suite passes under enforce. `deactivation.integration.test.ts` local helpers retyped `{cookie}` → `AuthHeaders`.
- **Dashboard:** new `csrfRetryExchange` (placed below `authExchange`, above `fetchExchange`) re-bootstraps the CSRF token via `ensureCsrfBootstrap` and replays the operation exactly once on `CSRF_VALIDATION_FAILED` (a `csrfRetried` context flag prevents looping). CSRF is removed from the session-recovery path: `authExchange.didAuthError` now uses `hasUnauthenticatedGraphQLError`, so a CSRF 403 never triggers `/auth/refresh` or sign-out. The now-orphaned `hasAuthRecoveryGraphQLError` was removed. `wonka` added as a direct dashboard dep (already transitive via urql) to author the exchange. The server CSRF check compares cookie vs header from the same request, so a 403 only occurs on a missing cookie — `ensureCsrfBootstrap` (not a stale-cookie clear) is the correct re-bootstrap, avoiding a `document.cookie` write.
- **Files changed:** `apps/api/src/app/security/csrf.ts`, `apps/api/test/helpers/graphql.ts`, `apps/api/src/modules/workspaces/workspace/deactivation.integration.test.ts`; `apps/dashboard/src/lib/{csrf-retry-exchange.ts (new),urql-client.ts,app-error.ts}`, `apps/dashboard/package.json` (+`wonka`); `docs/specs/0021-csrf-hardening.md`.
- **Tests:** `csrf.test.ts` — `/email/unsubscribe` exempt (helper + enforce-harness 200) + report-only info-metric assertion; new `csrf-retry-exchange.test.ts` — `isCsrfRetryableResult` (first CSRF retry / already-replayed / non-CSRF / success); `app-error.test.ts` — dropped the removed helper's test, kept CSRF-not-unauthenticated; `addCsrfHeaderToOperation`/`ensureCsrfBootstrap` already cover the live-header + bootstrap legs.
- **Commands:** api unit (541) · dashboard unit (1460) · api integration (597, disposable PG `:55432`, proves the harness threading) · dashboard csrf unit (29) · typecheck api/dashboard · lint (no warnings) · `check:source-boundaries` (1570).

### WP-06 — Invoice cursor opacity + billing webhook hardening (Verified)

- **Cursor opacity (P0):** `invoice-cursor.ts` previously did `base64url(JSON.stringify({k, i: stripeInvoiceId}))`, so the raw `in_…` id was base64-decodable. Replaced with deterministic AES-256-GCM: key + nonce-key derived from `TOKEN_SECRET` via HKDF; the 12-byte nonce is `HMAC(nonce-key, payload)` so encryption is deterministic — identical inputs yield identical tokens (stable GraphQL node ids + cursors) while distinct inputs never reuse a nonce. The id is encrypted (not recoverable from any client value), the GCM tag makes tampering decode to `null`, and the cursor stays reversible server-side for Stripe `starting_after` pagination. The 4-function API (`encode/decode` cursor + node id) and `DecodedInvoiceCursor` are unchanged, so the invoices resolver is untouched. Old base64-JSON cursors no longer decode (clean break; ephemeral page tokens, so a stale cursor just returns `INVALID_INPUT` and the client refetches page 1).
- **Out-of-order guard (P1):** added `workspace_billing.last_stripe_event_at` (drizzle migration `0001_exotic_masked_marvel.sql`, auto-generated; `db:check` clean). `syncStripeSubscription` now takes optional `eventCreatedAt`; when set (webhook path, derived from `event.created` in `syncSubscription`), the UPDATE is gated `last_stripe_event_at IS NULL OR last_stripe_event_at <= eventCreatedAt` and stamps `last_stripe_event_at`. A strictly-older event updates 0 rows and returns the existing (newer) row unchanged instead of throwing. `<=` (not `<`) because `event.created` is second-granular — same-second distinct events still apply (true replays are deduped by the `stripe_events` idempotency table). The in-app `change-plan/persist-change` caller passes no `eventCreatedAt`, so it is unguarded (immediate, authoritative) and behaves exactly as before.
- **Files changed:** `apps/api/src/modules/billing/helpers/invoice-cursor.ts`, `packages/database/src/schema/workspace-billing.ts`, `packages/database/src/repositories/workspace-billing/{types.ts,subscription.ts}`, `apps/api/src/modules/billing/webhook/billing-resolution.ts`; generated `packages/database/migrations/0001_exotic_masked_marvel.sql` + `meta/{_journal.json,0001_snapshot.json}`.
- **Tests:** `invoice-cursor.test.ts` rewritten — round-trip, **base64url-decode reveals no raw id**, deterministic node ids, tampered → null, wrong-kind → null, malformed → null (7). New `stripe-webhook.integration.test.ts` case: newer event B then older event A → billing keeps B's scale/yearly/active (A ignored). Existing webhook tests unchanged and green (the `<=` choice keeps same-second created→updated sequences working).
- **Commands:** invoice-cursor unit (7) · workspace-billing-invoices unit (7) + integration (4) · stripe-webhook integration (10) · billing integration (53) · database unit (20) + integration (75) · `db:generate` + `db:check` · typecheck api/database · lint · `check:source-boundaries`. Disposable PG on `:55432`.

### WP-03 — Password-reset timing parity (Verified)

- **Summary:** The unknown-account branch of `requestPasswordReset` returned after one indexed SELECT while the known-account branch ran argon2 work — a timing enumeration side-channel. Added `equalizePasswordTiming()` (one argon2 verify against a precomputed default-params hash) and call it on the unknown branch so both paths take comparable time. Spec 0011 §`requestPasswordReset` step 3 already documented the parity requirement, so no spec edit was needed.
- **Scope note:** `login.ts` has the same unknown-account timing gap but is **not** in WP-03's file list, so it was left untouched (see Follow-ups).
- **Files changed:**
  - `apps/api/src/modules/auth/helpers/password.ts` — `TIMING_EQUALIZER_HASH` + exported `equalizePasswordTiming`.
  - `apps/api/src/modules/auth/mutations/request-password-reset.ts` — await the equalizer before the unknown-account return.
- **Tests:** `apps/api/src/modules/auth/password-reset.integration.test.ts` — new test spies on `equalizePasswordTiming` and asserts it runs once on the unknown path (deterministic, not timing-based).
- **Commands:** typecheck · lint · source-boundaries · api integration (passed).

### WP-08 — Remove the no-op `signOutOtherSessions` toggle (Verified)

- **Summary:** The toggle was plumbed through SDL/validation/form/UI but `changePassword` always revokes other sessions regardless. Removed the field end-to-end and regenerated GraphQL types; always-revoke behaviour and the success toast are unchanged.
- **Files changed:** `apps/api/schema/auth.schema.graphql`, `packages/validation/src/auth.ts`, `packages/i18n/src/locales/en/account.ts`, `apps/dashboard/src/modules/account/lib/password-change-form.ts`, `apps/dashboard/src/modules/account/components/password-tab.tsx` (dropped the checkbox + now-unused `Checkbox`/`FieldContent` imports). Generated: `apps/api/generated/{resolvers,type-defs,schema.graphql}`, `apps/dashboard/graphql-env.d.ts`.
- **Tests (flipped in lockstep):** `password-reset.integration.test.ts` — old "`signOutOtherSessions:false` still revokes" test split into "rejects the removed field" + "always revokes other sessions". `apps/dashboard/.../password-change-form.test.ts` — 3-field form; dead-code assertion removed.
- **Commands:** `pnpm codegen` · typecheck · lint · source-boundaries · dashboard unit · api unit + integration · validation (passed).

### WP-09 — Authorize-first ordering sweep (Verified)

- **Summary:** Moved `assertEventEditable` after `requireEventPermission` in `createEventDate`/`updateEventDate`/`removeEventDate` and `reorderGuestlists`, matching the `update-event`/`grant-event-membership` reference pattern (existence/NOT_FOUND stays before auth because the permission check needs the loaded entity's `workspaceId`). In `deleteFile`, the uploader-self check now runs first (so the uploader can delete their own pending/failed/unlinked event image even when archived), and the event-image branch authorizes first; `assertEventEditable` is no longer called in delete (reserved for `setEventImage`). Active-link safety is still enforced by the `FILE_STILL_LINKED` reference check.
- **Files changed:** `create-event-date.ts`, `update-event-date.ts`, `remove-event-date.ts`, `guestlists/mutations/reorder-guestlists.ts`, `files/mutations/delete-file.ts`.
- **Tests:** unauthorized caller → `FORBIDDEN` (not `INVALID_INPUT`) on active **and** archived events for the 3 date mutations (`events/dates/resolvers.integration.test.ts`) + `reorderGuestlists` (`guestlists.integration.test.ts`); uploader deletes an archived-event image (`files/mutations/link-delete.integration.test.ts`).
- **Commands:** typecheck · lint · source-boundaries · api integration (passed).

### WP-07 quick win — `SidebarNav` Storybook permission key (Verified)

- **Summary:** The story granted a non-existent `workspace.activity.view`, so the Activity nav item was never exercised. Changed it to the canonical `activity.view` and added a play assertion that the Activity link renders.
- **Files changed:** `apps/dashboard/src/components/shell/SidebarNav.stories.tsx`.
- **Commands:** `pnpm --filter @runsheet/dashboard storybook:test run SidebarNav` (4/4) · typecheck · lint.

### WP-17 quick win — `formatRemarkTimestamp` wiring + timezone (Verified)

- **Summary:** Decision was to **do it** (the user's condition — small and no `notes→remarks` rename required — was satisfied). Added a required `timeZone` parameter so the time and the same-day "Today" check are both evaluated in the event timezone (the formatter previously used the runtime zone), and wired it into `mapNotes` (replacing `shortDateTime`, removing the previously-dead export). The `notes→remarks` identifier/URL rename remains WP-17-proper and was **not** done.
- **Files changed:** `apps/dashboard/src/modules/attendees/lib/attendee-remark-timestamp.ts` (+ `timeZone`, timezone-correct day comparison), its test (timezone-deterministic cases), and `attendee-detail-view-model.ts` (`mapNotes` wiring).
- **Commands:** dashboard unit (incl. the timestamp test) · typecheck · lint (passed).

### WP-18 — Permission-aware item-assign default (Verified)

- **Summary:** `assignItem` previously always defaulted assigned items to `pending` (the validation schema forced `approvalIntent: "PENDING_REVIEW"`). The default is now permission-aware: when `approvalIntent` is omitted, the resolver resolves the actor's unioned workspace∪event permission set (no-throw `resolveEventPermissions`) and defaults to `approved` when they hold `item.approve`, else `pending`. An explicit intent always wins; `APPROVED` (explicit or by default) still requires `item.approve`, enforced before any write. Seeded roles already matched the decision (Event Guestlist Manager has `item.approve`, `item_assigner` excludes it), so `roles.constants.ts` was not touched. Specs 0029/0032 text reconciliation was not in the WP-18 task list (item 5 was role-docs-only) — logged as a docs follow-up.
- **Files changed:** `packages/validation/src/attendees/assigned-items.ts` (`approvalIntent` → `.optional()`), `apps/api/src/modules/attendees/mutations/assign-item.ts` (permission-aware default), `apps/api/schema/attendee.schema.graphql` (description) + generated artifacts.
- **Tests:** `assigned-items.integration.test.ts` — flipped "creates one pending row per unit by default" → "defaults to approved … when the caller can approve" (Owner) and the quantity>1 activity-status assertion (`pending`→`approved`); flipped the `item_assigner` test to "defaults to pending when an assign-only caller cannot approve"; added "honors an explicit PENDING_REVIEW intent even when the caller can approve".
- **Commands:** `pnpm codegen` · validation unit · `assigned-items.integration.test.ts` (20/20) · typecheck · lint.

### WP-10 — Strict assigned-item state machine + idempotent activity (Verified)

- **Summary:** `applyAssignedItemsStatus` applied any target to any non-deleted row and wrote an activity row per id unconditionally. Added a pure `isAllowedAssignedItemTransition` (allowed: `pending→approved/declined`, `approved→revoked`, `revoked→pending`) and a per-row partition in the orchestrator: a same-status row is an idempotent no-op (skipped — no status write, no activity), a legal transition is applied, and any illegal source status throws `ASSIGNED_ITEM_INVALID_TRANSITION` before any write so the whole batch is rejected atomically. New stable error code added to `@runsheet/validation` ERROR_CODES (+ `http-status.ts` → 409).
- **Over-approval deferred (→ WP-24):** confirmed by exhaustive search that **no** allocation/limit/quota/capacity is read in the current assigned-item path (`item.quantityLimit`/`item_date_limits` live only in the items module; `assign-eligibility.ts` explicitly defers limits). The over-approval guard is therefore not implementable with the current data model and lands with the held 0032 order/allocation layer.
- **Files changed:** `apps/api/src/modules/attendees/helpers/assigned-item-status.ts`, new `helpers/assigned-item-transitions.ts`, `packages/validation/src/errors.ts`, `apps/api/src/core/errors/http-status.ts`.
- **Tests:** new `assigned-item-transitions.test.ts` (legal/illegal/same-status table); `assigned-item-status.integration.test.ts` — 6 new cases (illegal `declined→approved`/`revoked→approved`/`approved→declined`/`pending→revoked` rejected + status unchanged + no activity; no-op approve writes no activity; mixed legal+illegal batch rejected atomically). Existing legal-transition tests unchanged (none asserted illegal jumps).
- **Commands:** `assigned-item-status.integration.test.ts` (17/17) · api unit · typecheck · lint.

### WP-07 — Activity-feed cursor losslessness + hardening (Verified)

- **Summary:** Root cause was deeper than the ticket: the postgres.js driver truncates `timestamptz` to millisecond JS `Date`s before any cursor code runs, so encoding µs into the cursor JSON alone is a no-op. Fixed by reading `created_at` as a full-precision UTC text (`to_char(… 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`) for the cursor and comparing the keyset against the raw column via `::timestamptz` (new shared `activityCursorCreatedAtSql` + `buildActivityKeysetCondition`). The cursor wire format was already a string, so old millisecond-only cursors still decode (backward-tolerant). `WorkspaceActivityCursor.createdAt` changed `Date`→`string`. The codec is **shared** by the workspace feed and the target feed (attendee/partner/event activity), so both were updated consistently; `member-feed` uses a separate numeric cursor (out of scope — see follow-ups). Also: `totalCount` is now first-page-only (COUNT skipped on cursor pages; `ActivityConnection.totalCount` made nullable; dashboard sets it only on the first page); `requireWorkspacePermission` moved before input parsing (no INVALID_INPUT info-leak to non-members); `actorUserIds` UUID-validated (non-UUID → INVALID_INPUT; the >50 cap already existed, now tested).
- **Files changed:** `packages/database/src/repositories/activity-log/workspace-feed.ts`, `.../activity-log.repo.ts`, `.../activity-log/target-feed.ts`, `apps/api/src/modules/activity/queries/workspace-activity.ts`, `.../helpers/connection.ts`, `apps/api/schema/activity.schema.graphql` (nullable totalCount), `apps/dashboard/src/modules/activity/api/use-workspace-activity.ts` + generated artifacts.
- **Tests:** `workspace-feed-cursor.test.ts` (µs round-trip + legacy ms-shape decode); `workspace-feed-query.test.ts` (string cursor); `connection.test.ts` (string cursor); `workspace-activity.integration.test.ts` — sub-ms pagination via raw µs inserts (no row dropped), first-page-only totalCount (null on page 2), non-UUID actorUserId → INVALID_INPUT, >50 → INVALID_INPUT, non-member+bad-cursor → NOT_FOUND (auth-before-parse). attendee+partner activity integration verified no regression from the shared-codec change.
- **Commands:** activity helper unit (16) · `workspace-activity.integration.test.ts` (12) · attendee+partner activity integration (18) · `pnpm codegen` · typecheck · lint.

### WP-14 — Notifications tab copy wiring (Verified)

- **Summary:** Catalog-driven GraphQL copy was assessed as excessive churn (schema + mapper + fragment + double codegen), so the **smallest safe mapping** was used: extracted `resolveEmailPreferenceCopyKeys` into a dashboard lib covering all 16 catalog families — the 8 previously-unmapped billing (×6) + email_change (×2) families now resolve to the localized keys that already existed in `account.ts` instead of rendering the raw `{emailType}` string. Catalog-driven GraphQL is documented as the follow-up that removes the duplication. `upsertMany` now de-duplicates by `(userId, emailType)` (last value wins) so a same-key batch can't crash the `ON CONFLICT` write; the resolver's reject-on-duplicate validation is unchanged. Dead `listForUserAndTypes` repo method removed (grep-confirmed unused; `inArray` import dropped).
- **Files changed:** new `apps/dashboard/src/modules/account/lib/email-preference-copy.ts`, `apps/dashboard/src/modules/account/components/notifications-tab.tsx` (uses the lib), `packages/database/src/repositories/email-preferences.repo.ts` (dedup + removal).
- **Tests:** new `email-preference-copy.test.ts` (every catalog type → non-fallback copy; billing/email_change families covered; unknown → fallback); `email-preferences.repo.integration.test.ts` — `upsertMany` same-key batch → single row, last value wins.
- **Commands:** dashboard unit (parity, 3) · `email-preferences.repo.integration.test.ts` (3) · api integration (preferences resolver reject-on-dup still green) · typecheck · lint. No SDL/codegen change.

### WP-12 — Invitation event-grant staleness (Verified)

- **Summary:** (a) The drawer's revoke-and-resend payload re-submitted stale grants (deleted/archived event, deleted role), failing the whole resend; added a pure `filterNonStaleGrants` helper used to build `currentInvitationGrants`, so only valid grants reach the full-replacement payload. The builder is now staleness-agnostic (doc updated; its two stale-labeled tests replaced by the filter test). (b) `specificEventCount` is computed in the backend `eventAccessSummary` resolver and counted raw `eventGrants.length`; it now counts only non-stale grants (new `countNonStaleEventGrants` mirrors the frontend classification + `materialize` skip rules, reusing the per-request loaders). (c) Row-level invite errors always attached to the last draft row; the backend grant validator now enriches any thrown `ApiError` with the offending `{eventId, roleId}` (logic unchanged; `exposeDetails: true` so it reaches the client in production), `classifyInviteError` surfaces it as `targetGrant`, and `submitInviteMember` places the error on the matching draft row (last-row fallback when absent).
- **Files changed:** `apps/dashboard/.../invitations/lib/classify-invitation-event-grant.ts` (+`filterNonStaleGrants`), `.../components/invitation-detail-drawer/invitation-details-tab.tsx`, `.../lib/build-grant-replacement-payload.ts` (doc), `.../lib/invite-error-map.ts` (`targetGrant`), `.../lib/submit-invite-member.ts`, `apps/api/src/modules/workspaces/invitations/event-grants.ts` (error enrichment), `.../invitations/fields.ts` (non-stale count).
- **Tests:** `classify-invitation-event-grant.test.ts` (+`filterNonStaleGrants` cases); `build-grant-replacement-payload.test.ts` (stale tests removed, now upstream); `submit-invite-member.test.ts` — fallback-to-last + new "places the row error on the grant the backend identifies, not the last draft row"; `resolvers.integration.test.ts` — new "specificEventCount ignores stale grants" (active + archived-event grant → count 1).
- **Commands:** invitation lib unit (50) · invitations + event-grants integration (62) · typecheck · lint.

## Resolved (was in-progress) this batch

### WP-04 — Attendee-dates backfill + active-only date removal (Verified)

The active-only conflict check and sorted `dates_updated` metadata were already Verified
(code + tests). The remaining blocker — the `0007` backfill SQL body fenced behind the
`migrations/**` permission deny — was **resolved by the owner**: they ran `db:reset`
(`db:reset:schema` → `db:push` → `db:seed`) and reset the migration history, then
regenerated a single fresh `0000` baseline (`0000_many_iron_man.sql`) covering the full
current schema. There is no longer a journaled `0001→0006` path with an empty `0006`
no-op, so the legacy-attendee backfill is **obsolete** — a fresh `db:push`/`db:seed`
database has no un-backfilled legacy attendees. The integration harness
(`applyMigrations`) again finds a journal and migrates the per-worker test databases.

### Original WP-04 partial detail (superseded)

**Done & Verified (code + tests):**
- **Active-only conflict check:** `assertNoAssignedItemsOnRemovedDates` now blocks date removal only on `pending`/`approved` ("active") assigned items; `revoked`/`declined` no longer block. Docstrings already said "active", so they now match the code.
- **Sorted `dates_updated` metadata:** exported `compareEventDates` and added `orderEventDateIds`; the activity `from` list is now canonically sorted to match `to` (it previously came back in `eventDateId`/UUID order from `listByAttendeeIds`).
- **Files changed:** `apps/api/src/modules/attendees/helpers/attendee-dates.ts`, `apps/api/src/modules/attendees/mutations/update-attendee.ts`.
- **Tests:** `attendee-dates.integration.test.ts` — `it.each(["revoked","declined"])` removal-succeeds (behavior-pinning flip); canonical `from`/`to` ordering using controlled UUIDs so a raw by-id `from` would fail. Both verified against the integration suite.
- **Migration scaffold (Verified):** `0007_backfill_attendee_show_dates` created via `drizzle-kit generate --custom`; the journal entry (idx 7) and `0007_snapshot.json` (prevId chains to `0006`) are correct. The `0006` no-op was not edited.

**Superseded:** the `0007` backfill SQL body (previously fenced behind the `migrations/**` permission deny) is no longer needed — the owner reset the migration history to a single fresh `0000` baseline, so there is no `0001→0006` legacy path to backfill (see "Resolved (was in-progress) this batch" above).

**Scoped-out within WP-04 (not blocking):** the loader's duplicate `compareEventDates` (`apps/api/src/core/graphql/loaders/attendee-dates.ts`) was left in place — fully extracting it would require a `core → modules` import (backwards layering). The activity path uses the canonical module comparator; a proper shared home can be done in the WP-21/WP-22 cleanup. The P2/P3 `itemAssignmentScopeAllowsAttendees` JSDoc and the `applyAttendeeDateChange` row-lock items were not in this batch's WP-04 instruction list.

## Verification commands run (this batch — WP-18/10/07/14/12)

- `pnpm codegen` — regenerated GraphQL types after the WP-18 + WP-07 SDL changes; re-running yields no further drift (the 4 generated files match source).
- `pnpm typecheck` — 17/17 packages.
- `pnpm lint` — 16/16.
- `pnpm check:source-boundaries` — OK (1565 files).
- `pnpm --filter @runsheet/validation test` — 178 passed.
- `pnpm --filter @runsheet/api test` — 536 passed (105 files).
- `pnpm --filter @runsheet/dashboard test` — 1453 passed (213 files).
- `pnpm --filter @runsheet/api test:integration` — 594 passed (62 files), against a disposable Postgres on `:55432` (`TEST_DATABASE_URL`), now torn down.
- `pnpm --filter @runsheet/database test:integration` — 75 passed (14 files), same disposable Postgres.
- `pnpm codegen:check` — exits 1 only on `git diff --exit-code` for the (correct, uncommitted) regenerated artifacts on this feature branch; no unexpected drift.

## Follow-ups

- **WP-18 spec text (0029/0032):** reconciling the spec prose to the permission-aware default was not in the WP-18 task list (item 5 was role-docs-only, and seeded roles already match). Fold into the WP-23 docs sweep.
- **WP-14 catalog-driven copy:** the dashboard `email-preference-copy.ts` map duplicates the API catalog's `labelKey`/`descriptionKey` (catalog is server-side, not exposed over GraphQL). The follow-up is to expose `labelKey`/`descriptionKey` on the GraphQL `EmailPreference` type and drive the dashboard off them, removing the duplication (deferred — would be SDL + mapper + fragment + double codegen churn). `email-preference-copy.test.ts` guards parity until then. nl locale copy is also absent (en-only today).
- **WP-07 member-feed cursor:** `activity-log/member-feed.ts` uses a separate numeric (ms) cursor with the same sub-millisecond truncation class of bug; not part of 0013/WP-07 (different spec/surface). Flag for a dedicated follow-up if member-activity pagination needs µs losslessness.
- **WP-10 over-approval guard:** deferred to WP-24 — no allocation/limit model exists in the current assigned-item path. `ASSIGNED_ITEM_INVALID_TRANSITION` has no dashboard error-map entry yet (falls back to generic; the UI only sends eligible ids) — fold the mapping into WP-20.
- **`login.ts` timing parity** — the password-login unknown-account path has the same enumeration timing gap as the reset path. Out of scope for WP-03 (not in its file list); flag for WP-02 / a dedicated auth-timing follow-up.
- **Migrations git-tracked:** `packages/database/migrations/**` is git-tracked — baseline `0000_many_iron_man`, billing `0001_exotic_masked_marvel`, and the 0035 `0002_careful_odin` are committed. Generation is `pnpm db:generate` (drizzle-kit, additive); only hand-editing migration SQL via the Edit/Write tools is fenced by `.claude/settings.json`.

## Blocked / deferred packages

- **WP-24 Partner orders (0032)** — Held (owner decision); blocks WP-25.
- **WP-25 External portal (0033) / `apps/external`** — Held; hard-blocked by WP-24.
- **WP-26 Event templates (0031)** — Deferred (owner decision); `briefing_template_id` stays an inert forward-seam.
- **WP-27 Dashboard CSP** — **Blocked** on owner deployment/security decisions (see the
  WP-27 section above for the exact questions). No code changed; the API helmet keeps
  `contentSecurityPolicy:false`.
- **WP-28 0035 check-in frontend** — **Verified** (2026-06-18). Item-issuing UI +
  read-only lifecycle/check-in display shipped; perform/undo stay backend-only for a
  future dedicated check-in page.

## Roadmap completion

**All eligible roadmap packages are resolved.** WP-01 through WP-23 and WP-28 are
**Verified**; WP-24/WP-25 are **Held** and WP-26 is **Deferred** (owner decisions);
WP-27 (dashboard CSP) is **Blocked** on owner deployment/security decisions (exact
questions recorded in the WP-27 section above). Phases 1–4 of the roadmap are complete.

**Remaining owner actions:**

- **WP-27 dashboard CSP** — answer the four blocking questions (prod API + storage/CDN
  origins; inline-style `'unsafe-inline'`-vs-hash policy; Stripe/embed origins; the
  report-only→enforce rollout + report-uri, coordinated with the CSRF flip).
- **CSRF enforce flip** — gated on the production report-only monitoring window (WP-11
  cleared the code prerequisites) and the WP-27 CSP work.
- **`domain_events` table DROP** — owner-authored migration (the relay code is gone;
  `migrations/**` is write-fenced).
- **Held/deferred builds** — WP-24 partner orders (0032), WP-25 external portal (0033),
  WP-26 event templates (0031) remain owner-gated, forward-seams preserved.
