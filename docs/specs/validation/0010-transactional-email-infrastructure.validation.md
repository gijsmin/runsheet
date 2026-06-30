# Validation: 0010 - Transactional Email Infrastructure

Source spec: `./docs/specs/0010-transactional-email-infrastructure.md`
Task dir: `./docs/tasks/0010-transactional-email-infrastructure/` (7 tasks)

## Status

- Implementation status: **Mostly complete**
- Confidence: **High**
- Risk level: **Medium**

Verification evidence (2026-06-17): `pnpm typecheck`/`lint` PASS; unit tests PASS (incl. `packages/email/*`, `apps/api/.../email/outbox/*`); `apps/api` integration PASS (569/569) incl. `email/preferences/resolvers.integration.test.ts`; `packages/database` integration PASS (74/74) incl. `email-outbox.repo.integration.test.ts`, `domain-events.repo.integration.test.ts`.

The transactional-outbox core is well-built and the redaction/encryption story is solid. Three things keep this from "Complete": **(a)** AC10 welcome email is unimplemented; **(b)** a **durability gap** — stream-trigger-only delivery with no fallback poller means a failed post-commit publish strands a committed critical-email row (SEC1); **(c)** a large **orphaned domain-event relay subsystem** ships with a live DB table but zero runtime producers/consumers (CQ1). Most other "differences" are the architecture having moved on from the spec (provider/worker relocated to `@runsheet/email` + `apps/worker`), i.e. spec drift, not defects.

## Scope reviewed

- `packages/email/src/**` (`index.ts`, `registry.ts`, `definitions.ts`, `render*`, `template-key.ts`, `redaction.ts`, `provider/{factory,resend,capture,classify-error}.ts`, `worker/{worker,tick,process-one-by-id,backoff}.ts`, `outbox/body-encryption.ts`, `templates/*`)
- `packages/database/src/schema/{email-outbox,domain-events}.ts`; `repositories/{email-outbox(+ subdir claim/settle/maintenance/retention),domain-events}.repo.ts`
- `apps/api/src/modules/email/**` (`config.ts`, `outbox/{enqueue,publish-email-send-requested}.ts`, `routes/{internal-email-routes,unsubscribe}.ts`, `preferences/*`, `unsubscribe/{token,apply}.ts`, `queries/my-email-preferences.ts`, `mutations/update-email-preferences.ts`)
- `apps/worker/src/{server.ts, email/start.ts, handlers/email-send-requested.ts, config/email-worker.ts, events/{relay,dispatcher}.ts}`
- `apps/api/src/modules/workspaces/mutations/create-workspace.ts`, `invitations/.../invite-workspace-member.ts`
- `packages/observability/src/{redaction,telemetry-sanitizer}.ts`; `packages/events/src/publish-domain-event.ts`
- Tests across all of the above.

## Spec/task implementation matrix

| Spec item / task | Status | Evidence | Notes |
|---|---|---|---|
| AC1: `@runsheet/email` exports registry/render/template-key/types + template tests | Implemented | `packages/email/src/index.ts`; `render.test.ts`, `template-key.test.ts` | Broader than spec (16 templates vs 5). |
| AC2: `preview` server renders templates at :3030 | **Unclear** | `packages/email/src/preview/preview-data.ts`; `scripts/export-html.ts` | preview-data exists; server not executable in read-only review. |
| AC3: backend email module layout (provider/worker/outbox/routes in apps/api) | **Different** | `apps/api/src/modules/email/*`; provider/worker now in `packages/email/src/*` | Intentional migration; matches spec Audit notes, not original AC3 wording. |
| AC4: `email_outbox` table + columns/enums/indexes; migration applies | Implemented | `schema/email-outbox.ts` (7 indexes); `migrations/0000_breezy_siren.sql` | Migrations live in `packages/database/migrations`, not `apps/api/drizzle` (spec text stale). |
| AC5: AppContext exposes `mail: MailProvider` selected at boot | **Different** | `app-context.ts` exposes `pubsub`, not `mail`; provider built in `apps/worker/src/email/start.ts` | Provider construction moved to worker. AC5 as written obsolete. |
| AC6: prod fails fast when resend env missing | **Partial** | `apps/worker/.../email-worker.ts validateEmailWorkerEnv`; `apps/api/.../email/config.ts` | Validation split across two apps; worker resend validation only runs when `isEmailWorkerEnabled()` (push handler uses provider regardless — see CQ2). |
| AC7: `capture` opens no socket; prints to stdout; logs recipientHash only | **Partial** | `provider/capture.provider.ts` (in-memory, no I/O); default log is a no-op; `tick.ts` recipientHash log | No socket ✓; recipientHash-only ✓; **"print to stdout" not satisfied** in the running worker (no log callback wired — DIFF7). |
| AC8: `enqueueEmail` in originating tx; renders; non-sensitive plaintext / sensitive encrypted; failure rolls back | Implemented | `outbox/enqueue.ts`; `invite-workspace-member.ts` calls inside tx | Encrypts when `containsTokenUrl` OR `unsubscribeUrl` present (broader than spec). |
| AC9: `inviteWorkspaceMember` enqueues invitation; returns `emailSent` | Implemented | `invite-workspace-member.ts:145-200` | Integration asserts `emailSent` but not the row/recipientHash/metadata nor render-failure rollback (test gap). |
| AC10: `createWorkspace` enqueues `system.workspace_ready.v1` for first workspace | **Missing** | `create-workspace.ts` has **no** enqueue; `existsAnyByUser` not in repo | Welcome email unimplemented; template + catalog entry orphaned. DIFF1. |
| AC11: worker claims via `SELECT FOR UPDATE SKIP LOCKED`, settles, no double-claim | **Partial** | `email-outbox/claim.ts` `claimDue` uses `.for('update',{skipLocked})`; `tick.ts` | Mechanism correct but batch poller path **not started in prod** (stream-trigger-only) and has **no concurrency test**; only single-row `claimById` integration-tested. |
| AC12: transient→backoff retry, permanent→fail immediately, redacted per-attempt log | Implemented | `tick.ts sendClaimedEmailRow`; `backoff.ts`; `classify-error.ts` | No unit test for backoff envelope or flaky-provider sequence. |
| AC13: stale locks reclaimed next tick | **Partial** | `maintenance.ts reclaimStaleLocks`; `tick.ts` | No test for batch reclaim; `claimById` stale path IS tested. |
| AC14: body purge lifecycle (sent/failed retention, stale-queued cancel) | **Partial** | `settle.ts`, `maintenance.ts`, `retention.ts runRetentionSweep` | Implemented; runs every 60th tick of the (un-started) poller. No tests. |
| AC15: logger never receives subject/body/recipient/token/credentials | Implemented | `observability/redaction.ts`; `telemetry-sanitizer.ts` | Exceeds spec. |
| AC16: `containsTokenUrl` templates encrypt html/text; decrypt only to send; no raw token URL persisted | Implemented | `definitions.ts`; `enqueue.ts` encrypts; `tick.ts decryptOutboxBody` | AES-256-GCM. **No test** proving persisted columns lack raw token URL (task 07 requirement unmet). |
| AC17: mailer writes no activity rows | Implemented | no `record.ts` calls in `packages/email`/`enqueue.ts` | Confirmed. |
| AC18: `POST /internal/email/tick` removed; `GET /internal/email/health` behind HMAC | Implemented | `routes/internal-email-routes.ts` | Matches Audit notes. |
| AC19: `system.*`/`event.*` documented; no event-namespace code; no attachments column | Implemented | `template-key.ts`; schema (no attachments) | Met. |
| AC20: no GraphQL surface beyond `emailSent` doc-string | **Different** | `queries/my-email-preferences.ts`; `mutations/update-email-preferences.ts` | Email-preferences surface added (belongs to later spec 0019). |
| AC21: no nodemailer/SMTP in this spec | Implemented | provider kinds `resend|capture` only | Met. |
| Task 01-07 | Implemented/Partial/Different | (see per-AC rows) | Tasks predate the approved design; superseded by the migrated layout. Task 06/07 **Partial** — major test gaps (backoff/retention/concurrency/encryption). |

## Implementation vs spec differences

- **DIFF1 — `createWorkspace` welcome email unimplemented (AC10).** Spec: enqueue `system.workspace_ready.v1` for the user's first workspace via `existsAnyByUser`. Code: no enqueue; `existsAnyByUser` does not exist; the `workspace-ready.tsx` template + catalog entry are orphaned. **Assessment: implementation incomplete — feature is required** (owner confirmed 2026-06-17 the welcome email is a product requirement; **implement it, do not drop the template**). Files: `mutations/create-workspace.ts`, `packages/email/src/templates/workspace-ready.tsx`, `email/preferences/catalog.ts`. *Verified: confirmed.*
- **DIFF2 — Push-only delivery, no poller fallback.** Spec described durable processing with two worker drivers. Code: `publishEmailSendRequested` fires a best-effort post-commit Pub/Sub trigger and **swallows** publish failures (`manualRecoveryRequired` log); no poller wired in `apps/worker/src/server.ts`. **Assessment: spec outdated** (design is intentional, documented in `docs/pubsub-migration.md`) — but the durability gap is real (SEC1). Files: `outbox/publish-email-send-requested.ts`, `worker/server.ts`, `worker/events/relay.ts`.
- **DIFF3 — AppContext exposes `pubsub`, not `mail`.** Provider lives in worker. **Spec outdated** (AC5). `app-context.ts`, `worker/email/start.ts`.
- **DIFF4 — Module layout migrated; no `dedupe-key.ts`/`buildDedupeKey`.** `dedupeKey` is a raw pass-through arg no caller sets. **Spec outdated.** `email/outbox/enqueue.ts`.
- **DIFF5 — 16 templates + i18n locale arg (spec said 5, English-only).** Expected growth from 0011/0017/billing. **Spec outdated.** `registry.ts`, `definitions.ts`, `template-key.ts`.
- **DIFF6 — Email-preferences GraphQL + unsubscribe REST added.** Belongs to spec 0019. **Spec outdated** (AC20). `queries/my-email-preferences.ts`, `mutations/update-email-preferences.ts`, `routes/unsubscribe.ts`.
- **DIFF7 — `capture` provider logs nothing to stdout.** `createCaptureProvider`'s default `log` is a no-op and the worker passes no callback. **Assessment: implementation drift (dev-only path)** — redaction guarantee still upheld. Fix: pass a redaction-safe stdout callback, or update the spec. `provider/capture.provider.ts`, `worker/email/start.ts`. *Verified: confirmed.*

## Code quality findings

### Critical
None.

### High

- **CQ1 — Orphaned domain-event relay subsystem (dead code with a live DB table).** `createDomainEventRelay`/`runDomainEventRelayOnce` are never started (`server.ts` wires only the Valkey stream consumer); `DomainEventDispatcher` is a bare type; `publishDomainEvent` is called only by a `describe.skipIf` test. The `domain_events` table, its registered repo (`domainEvents`), and indexes ship with **zero runtime producers/consumers** — a superseded alternative to the direct `publishEmailSendRequested` design. `boundaries.test.ts:104-114` even *bans* the relay from `server.ts`. **Evidence:** `worker/events/relay.ts` (~227 LOC), `dispatcher.ts`; `packages/events/src/publish-domain-event.ts`; `database/.../domain-events.repo.ts` (~202 LOC) + schema. **Impact:** ~500+ LOC + a live table carry maintenance cost and **mislead readers into thinking a relay fallback exists** (`relay.test.ts` gives false confidence). **Recommendation:** decide — either wire the relay as the SEC1 durability backstop, or delete relay/dispatcher/`publishDomainEvent`/domain-events repo+schema and drop the table in a migration. Do not leave it half-built. **Scope:** Medium refactor. *Verified: confirmed.*

### Medium

- **CQ2 — Dead email-worker enable flags.** `email.enabled`/`EMAIL_WORKER_ENABLED`/`MAIL_WORKER_INPROCESS` gate nothing: `server.ts` only checks `env.pubsubPush.enabled`; `createEmailWorker` is instantiated only in tests. Operators setting these flags get no effect, and resend-key validation hangs off a flag unrelated to whether the push handler uses the provider. **Evidence:** `worker/config/email-worker.ts:75-80,134-138`; `worker/server.ts`. **Recommendation:** either consume `email.enabled` to start the poller, or remove the plumbing and validate provider env unconditionally when the push handler is enabled. **Scope:** Small change.
- **CQ3 — `sendClaimedEmailRow` treats empty-string body as purged (latent bug).** Guard `if (!row.subject || !row.html || !row.text)` marks the row failed with `BODY_PURGED`; an empty string is falsy, so a legitimately-rendered empty part would be misclassified and permanently failed. Purge sets columns to **null**, so `null` is the correct sentinel. **Evidence:** `worker/tick.ts:150-162`. **Impact:** no current template triggers it (real templates render non-empty; sensitive bodies are encrypted, never empty) — latent/brittle. **Recommendation:** use `row.subject == null || row.html == null || row.text == null`. **Scope:** Small change. *Verified: confirmed (real but latent).*

### Low

- **CQ4 — `claimDue` UPDATE doesn't re-assert `status=queued`.** Safe today (rows row-locked in the same tx) but a footgun if select/update are ever decoupled. Add the queued/`bodyPurgedAt` predicate as defense-in-depth (mirroring the more-defensive `claimById`). `email-outbox/claim.ts:42-51`.
- **CQ5 — `forgotPasswordCollapseSeconds` plumbed but unused in 0010** (belongs to 0011). Harmless forward hook. `email/config.ts:35,140`.
- **CQ6 — Encryption envelope hardcodes `KEY_ID='primary'` with no rotation path.** The envelope carries a keyId (good intent) but there's no key registry, so rotating `MAIL_OUTBOX_BODY_ENCRYPTION_KEY` would strand in-flight encrypted rows. Spec defers rotation, so acceptable for MVP — document "drain before rotate" or add a keyId→secret map. `outbox/body-encryption.ts:4,34-44`.

## Test coverage findings

- **Existing:** template render/key/format/theme tests; `worker/process-one-by-id.test.ts` (claim+send+settle, already-sent no-op, fresh-lock); `worker/worker.test.ts` (tick-overlap suppression only); `email-outbox.repo.integration.test.ts` (6 `claimById` cases); `email/outbox/enqueue.test.ts` (preference enforcement); unsubscribe/preferences tests; `email-send-requested.test.ts`; `events/relay.test.ts` (for the orphaned relay).
- **Missing (notable):**
  - **Encryption unit tests (task 07 required):** `encryptOutboxBody`/`decryptOutboxBody` round-trip, wrong-key auth-tag failure, malformed-envelope rejection, nonce uniqueness — **none exist**.
  - **"Sensitive enqueue persists encrypted, no raw token URL in plaintext columns"** (task 07 AC) — absent.
  - **`claimDue` batch concurrency** (two workers, N rows, no double-claim under real SKIP LOCKED) — absent (only single-row tested).
  - **`computeBackoffMs` envelope** + flaky-provider backoff sequence — absent.
  - **`runRetentionSweep`/`purgeDueBodies`/`cancelStaleQueued`/`reclaimStaleLocks` (batch)/`tickOnce` end-to-end** — absent.
  - **Invitation outbox-row assertions** (recipientHash, metadata `{workspaceId,invitationId,source,criticality}`, templateKey, render-failure rollback) — absent.
  - **Welcome-email** test (feature missing — DIFF1).
- **Weak:** `worker.test.ts` covers only tick-overlap, not actual send/settle/backoff/retention; invitation integration asserts `emailSent:true` but not the row contents.
- **Edge cases:** publish-failure-after-commit (`manualRecoveryRequired` stuck-queued) untested; empty vs null body (CQ3); wrong/rotated key on decrypt at send; `maxAttempts` boundary (final transient → `markFailed` not `scheduleRetry`); lease-lost (`warnIfLeaseLost`) path.

## Dead code and duplication

- **Dead code (High):** entire domain-event relay subsystem — see CQ1.
- **Dead code (Medium):** in-process email poller (`createEmailWorker`) + its enable flags are runtime-dead — see CQ2.
- **Unused:** `workspace-ready.tsx` template + its preference-catalog entry + `bodyRetentionMs` (never produced — DIFF1). `EmailConfig.forgotPasswordCollapseSeconds` (forward hook for 0011 — CQ5).

## Readability, comments, and JSDoc

- `outbox/body-encryption.ts:3,33-44` — the `enc:v1` prefix-as-two-tokens trick (split on `:`, validate `enc`+`v1`) is subtle. Add a comment documenting the envelope grammar (`enc:v1:keyId:iv:tag:ciphertext`, base64url fields can't contain `:`).
- `worker/server.ts:28-37` — the no-poller-fallback invariant (the most safety-critical property) is only a code comment; ensure `docs/pubsub-migration.md` is the canonical reference and link it from the spec.
- `provider/classify-error.ts:83-90` — all non-401/403/413/429 4xx map to permanent `INVALID_RECIPIENT`; note in a comment that this coarse mapping deliberately treats generic 4xx as permanent.

## Security, permissions, and data consistency

- **SEC1 (data-consistency) — High: no durability backstop for committed outbox rows.** Enqueue commits the row in the originating tx; `publishEmailSendRequested` fires a best-effort post-commit trigger and **swallows publish failures**. The worker is stream-trigger-only with **no poller fallback**, so a publish failure (or crash between commit and publish) leaves a committed, never-delivered email row needing manual recovery. For **critical security emails** (invitation today; future password-reset/verification) a successful mutation can yield a silently undelivered email. **Evidence:** `outbox/publish-email-send-requested.ts:23-61`; `worker/server.ts:28-37`; `invite-workspace-member.ts:145-195`; dormant `relay.ts`. **Recommendation:** add an automatic backstop (periodic re-publish sweeper of stuck `queued` rows, or start the relay/low-frequency poller); until then treat as a documented operational risk and **alert on `oldestQueuedAgeMs`** (already on the health endpoint). *Verified: confirmed; note this is an accepted-tradeoff design, but the risk is real.*
- **SEC2 (authentication) — Low:** `safeCompare` in the internal health route returns early on length mismatch before `timingSafeEqual`, leaking secret length via timing. Secret length is low-value; consider hashing both sides to fixed length for consistency. `routes/internal-email-routes.ts:10-13`.
- **SEC3 (external-access) — Low:** public unsubscribe token has no expiry/iat; a leaked URL stays valid indefinitely but only toggles a non-mandatory preference (reversible; mandatory security emails are guarded in `apply.ts`). Consider adding expiry if abuse is a concern. `unsubscribe/token.ts`.
- **SEC4 (data-consistency) — Low:** `recipient_email` is stored in plaintext for the row's lifetime; bodies are purged/encrypted but addresses are not, and there is no whole-row hard-delete (spec defers 90-day deletion). Matches the spec's deferred decision; track as compliance follow-up. `schema/email-outbox.ts`.

## Recommended action plan

1. **Must fix before production:**
   - **SEC1** — add an automatic durability backstop for committed outbox rows (re-publish sweeper or start the relay/poller), or at minimum production alerting on `oldestQueuedAgeMs`. Critical-email delivery currently has no automatic retry on publish failure.
   - **DIFF1 / AC10 (owner-confirmed required, 2026-06-17)** — implement the first-workspace welcome enqueue: add `existsAnyByUser` to the memberships repo, best-effort `enqueueEmail(system.workspace_ready.v1)` after the owner-membership insert, and publish post-commit (subject to the SEC1 durability fix). **Keep** the `workspace-ready` template + catalog entry. AC10 is currently unmet.
2. **Should fix soon:**
   - **CQ1** — resolve the orphaned domain-event relay (wire as the SEC1 backstop, or delete relay/dispatcher/`publishDomainEvent`/domain-events repo+schema+table).
   - **Test gaps** — add encryption round-trip/wrong-key/malformed/nonce tests + the "sensitive row persists encrypted, no raw token URL" enqueue test (task 07); add a real-Postgres `claimDue` two-worker concurrency test + `tickOnce`/retention/backoff tests.
   - **CQ2** — remove or consume the dead `EMAIL_WORKER_ENABLED`/`MAIL_WORKER_INPROCESS`/`email.enabled` flags.
   - **CQ3** — change the purge guard to null checks so empty-string bodies aren't misclassified.
3. **Nice to have:** DIFF7 (wire capture stdout log); CQ4 (defensive `claimDue` predicate); CQ6 (key-rotation docs/map); extend invitation integration test to assert row contents + render-failure rollback.
4. **Spec/documentation updates:** AC3/AC5 (provider/worker in `@runsheet/email`/worker; `AppContext.pubsub`; `POST /internal/email/tick` removed; no `dedupe-key.ts`); AC10 status; record the Valkey-stream + backstop architecture as canonical (link `docs/pubsub-migration.md`); note out-of-scope growth (email preferences, unsubscribe, billing/google/email-change/password templates, i18n) and point to owning specs; fix migration location (`packages/database/migrations`).

## Open questions for Gijs

1. **Welcome email (AC10): RESOLVED 2026-06-17 — required.** `createWorkspace` must send `system.workspace_ready.v1` for the user's first workspace. Implement `existsAnyByUser` + best-effort enqueue; **keep** the template + catalog entry. Now a **must-fix** (see Action plan §1), not an open question.
2. **Domain-event relay:** Is it intended to become the durability backstop for the stream-trigger design, or is it abandoned? This drives whether SEC1 is mitigated by existing code or needs new code, and whether CQ1's dead code should be deleted.
3. **Outbox durability risk (SEC1):** Has product accepted that a post-commit publish failure permanently strands a committed **critical-email** row pending manual recovery, with no automatic retry?
4. **Encryption key rotation (CQ6):** Should `MAIL_OUTBOX_BODY_ENCRYPTION_KEY` rotation be supported now (the keyId field implies it), or is drain-before-rotate acceptable for MVP?
