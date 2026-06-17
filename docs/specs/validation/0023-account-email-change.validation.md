# Validation: 0023 - Account Email Address Change

Source spec: `./docs/specs/0023-account-email-change.md`
Task dir: `./docs/tasks/0023-account-email-change/` (01–09)

## Status

- Implementation status: **Mostly complete**
- Confidence: **High**
- Risk level: **Low**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `email-change.integration.test.ts` (20+ cases) + token helper tests; dashboard landing-state + pending tests. The dual-token flow, atomic confirm (users + auth_identities + verified_at + session revocation), uniqueness race handling, and token hygiene are all correct and well-tested. Gaps: a **missing cancellation-notification email** (spec-required, product decision), some required **activity-log-absence / structured-log assertions** are absent, and a dev-only two-secret collapse. The Google-divergence hint that the validator flagged as missing was **refuted on verification — it exists** (in the Google tab).

## Scope reviewed

`schema/email-change-requests.ts` + repo; backend `auth/mutations/{request,confirm,cancel}-email-change.ts`, `cancel-email-change-by-token.ts`, `helpers/{email-change-token,email-change-cancel-token,action-token,email-change-logging,security-email}.ts`, `mappers/email-change-request.ts`, `constants.ts`; `users/fields.ts`; `auth.schema.graphql`/`user.schema.graphql`; `app/config/auth.ts`; `core/http/rate-limit.ts`; `users.repo.ts`/`auth-identities.repo.ts`; `email/outbox/enqueue.ts`, `preferences/catalog.ts`; `packages/email/{registry,definitions,build-url}.ts` + templates; dashboard `account/components/email-field.tsx`, `hooks/use-profile-form.ts`, `account/api/*`, `account/lib/{email-change-pending,account-error-map}.ts`, `auth/lib/{verify-email-landing-state,cancel-email-change-landing-state}.ts`, routes `verify-email.tsx`/`cancel-email-change.tsx`, `account/components/google-tab.tsx`; `i18n/{account,auth}.ts`; tests above.

## Spec/task implementation matrix

| Item | Status | Evidence | Notes |
|---|---|---|---|
| AC1: `email_change_requests` table (+ indexes, cancel_token_hash, terminal-state CHECK) | Implemented | `schema/email-change-requests.ts:14-54`; migration :179-196 | |
| AC2: request/cancel/confirm mutations w/ authz + validation | Implemented | `resolvers.ts:24-31`; request requireAuth; confirm token-proven; cancelByToken public | |
| AC3: two emails on request (verify-to-new + notice-to-old) | Implemented | `request-email-change.ts:142-174`; test:195-202 | new reuses email_verification template w/ `intent=email_change` |
| AC4: confirm atomically updates email + identity + providerAccountId + verified_at + revokes sessions | Implemented | `confirm-email-change.ts:57-131`; test:392-467 | single tx |
| AC5: cancel in-app + via old-email link | Implemented | `cancel-email-change.ts` + `cancel-email-change-by-token.ts`; test:315-376 | |
| AC6: pending state in Profile tab; no ambiguity | Implemented | `email-field.tsx:135-183`; `User.pendingEmailChange` | inline-editable field, not button+dialog (DIFF-1) |
| AC7: new-email uniqueness race handled (re-check at confirm) | Implemented | `confirm-email-change.ts:61-66`; test:469-495 | final guard `users_email_idx` UNIQUE (CQ-2) |
| AC8: rate limits | Implemented | per-user(3)/per-IP(10)/day + Fastify per-IP 10/min | per-IP daily + per-minute not unit-tested |
| AC9: no activity rows; structured logs | Implemented | no `core/activity` import (grep clean) | test does NOT assert activity-log absence (gap) |
| AC10: no new permission keys | Implemented | caller/token-scoped | |
| AC11: Google identity preserved; divergence surfaced | Implemented | backend preserves (`auth-identities.repo.ts:161-195`, test:633-670); **hint exists in Google tab** | validator flagged "missing" → **refuted** (DIFF-3) |
| AC12: confirm token (TOKEN_SECRET) + cancel token (independent HMAC); both 24 base64url | Implemented | `email-change-token.ts`; `email-change-cancel-token.ts` | dev secrets collapse to same default (CQ-1) |
| AC13: landing routes `/verify-email?intent=email_change` + `/cancel-email-change` | Implemented | `verify-email.tsx:53-57`; `cancel-email-change.tsx` | cancel landing submits malformed tokens (CQ-3) |
| Spec: informational email to new address on cancel | **Missing** | no enqueue in either cancel path; no `system.email_change_cancelled` template | DIFF-2 (task 07 marked optional) |
| Spec: deactivated-user email-change rejected | **Unclear** | `users` has no account-level deactivation column | deactivation is workspace-scoped (Open Q) |
| Cancel token shape | **Different** | random + stored hash, not deterministic `hmac(secret,requestId)` | stronger; spec body §Data Model already has cancel_token_hash (DIFF-4) |

## Implementation vs spec differences

- **DIFF-1 — Inline-editable email field, not a button + confirm dialog.** Pending state + cancel CTA present; backend contract unchanged. *Spec/task outdated* — coherent UX redesign.
- **DIFF-2 (*verified*, → cancellation email) — No informational email to the new address on cancel.** Spec §Resolver step 4 + State Transitions require it; task 07 already downgraded it to optional. **Product decision** — implement on both cancel paths or drop from spec. *(Note: the spec audit's "no material gaps" claim is inconsistent with this.)* See Open Q.
- **DIFF-3 (*REFUTED* — not a gap) — Google-divergence hint EXISTS.** The validator reported it missing from the Profile tab; verification found it in the **Google tab** (`google-tab.tsx:30-33,85-92`, i18n `account.google.emailDivergence.notice`). The spec is internally inconsistent (AC11/Decisions Applied say "Profile tab"; Decisions Finalized #2 says "Google tab"); code matches the Google-tab statement. *Spec drift — reconcile AC11/task 09 to say Google tab.* No missing feature.
- **DIFF-4 — Cancel token is random + stored hash** (not deterministic). *Spec/task-03 outdated* — stronger; matches spec body §Data Model.
- **DIFF-5 — Cancel via GraphQL `cancelEmailChangeByToken` + `/cancel-email-change` dashboard route**, not a REST landing route (spec internally inconsistent). *Spec/task outdated.*
- **DIFF-6 — Error codes `EMAIL_ALREADY_IN_USE`/`INVALID_INPUT`/`RATE_LIMITED`** (task said `EMAIL_TAKEN`/`INVALID_TOKEN`/`TOO_MANY_REQUESTS`). *Task outdated* — code matches the repo ErrorCode registry.
- **DIFF-7 — Request enqueues both emails INSIDE the tx** (render/insert failure rolls back the request row), unlike sibling `request-password-reset` which swallows. *Both acceptable* — delivery still best-effort via the worker. See Open Q.

## Code quality findings

### Critical / High / Medium — none.

### Low
- **CQ-1 (security, *verified*) — Confirm + cancel token secrets collapse to the same dev default.** Both `TOKEN_SECRET` and `emailChangeCancelTokenSecret` fall back to `DEV_DEFAULT_TOKEN_SECRET` outside production (`config/auth.ts:8,27-29`); production enforces both via `validateProductionSecret`. The spec's whole point of an independent cancel secret is that a leak of one can't forge the other — not exercised in dev/tests. **Rec:** distinct dev defaults (e.g. append `-cancel`). Small change.
- **CQ-2 (error-handling) — Confirm-time uniqueness race can surface as INTERNAL.** Between the `findByEmail` recheck and `updateEmailAndMarkVerified` another tx could claim the email; the `users_email_idx` UNIQUE then throws a raw violation (whole tx rolls back, token not consumed) surfacing as generic INTERNAL instead of `EMAIL_ALREADY_IN_USE`. `confirm-email-change.ts:61-82`. Extremely narrow window; data integrity preserved. **Rec:** catch the unique-violation → re-throw `EMAIL_ALREADY_IN_USE`. Small change.
- **CQ-3 (readability) — Cancel landing submits malformed tokens** (`shouldSubmit:true` even for `kind:'invalid'`), so the route POSTs a clearly-malformed token (server rejects pre-lookup with INVALID_INPUT, consuming a rate-limit slot). `cancel-email-change-landing-state.ts:18-27`. **Rec:** `shouldSubmit:false` for malformed tokens. Small change.
- **CQ-4 (architecture) — `createIgnoringTokenHashConflict` + 5× retry loop is heavier than needed** for 144-bit tokens (siblings just insert). `request-email-change.ts:125-185`. **Rec:** drop the loop for a plain insert, or document the divergence. Small change.
- **CQ-5 (dead-code) — Redundant `isNotNull(requestedIp)`** in `countCreatedForIpSince` (the `eq()` already excludes NULLs). `email-change-requests.repo.ts:158-173`. **Rec:** remove. Small change.

## Test coverage findings

- **Existing (strong):** `email-change.integration.test.ts` (20+ cases: request 2-emails, supersede, same-as-current, taken-email both states, per-user daily rate limit, unauth, cancel in-app/idempotent/byToken, confirm happy + race + expired/consumed/cancelled/superseded + malformed-short-circuit + concurrent-one-wins + missing-identity + google-untouched + pendingEmailChange owner-only + stored-hash shape); token helper tests; dashboard `email-change-pending.test.ts`, `cancel-email-change-landing-state.test.ts`.
- **Missing (spec/task-required):** **activity_log-absence assertion** after request/confirm/cancel (AC9/task 08 — currently correctness-by-construction); **structured-log content assertions** (`sessions_revoked_count`, hashed-not-raw emails); **per-IP daily rate-limit** (only per-user covered); dashboard `getConfirmEmailChangeResultState` + `mapRequestEmailChangeError` branches; the "previous-email password-reset no longer resolves" end-to-end check; email-template snapshots.
- **Weak:** the supersede test doesn't assert the NEW token confirms; rate-limit test uses cancelled rows but doesn't prove a 4th non-terminal attempt is blocked.
- **Recommended:** activity-log-absence + structured-log/redaction assertions; per-IP daily limit; the two dashboard helper tests; the OLD-email-reset-no-longer-resolves test.

## Dead code and duplication

- **Duplication:** two byte-identical 24-char token regexes in `verify-email-landing-state.ts:3-4`; the action-token pattern re-declared in ≥4 places — collapse the dashboard duplicates to one shared constant.
- **Unnecessary-abstraction:** the token-collision retry loop (CQ-4).
- Redundant `isNotNull` (CQ-5).

## Readability, comments, and JSDoc

- `config/auth.ts:8,27-29` — distinct cancel-token dev default + a comment on the independence requirement (CQ-1).
- `cancel-email-change-landing-state.ts:18-27` — short-circuit malformed tokens (CQ-3) or comment the deliberate parity choice.
- `request-email-change.ts:142-185` — comment that the outbox insert is intentionally transactional while delivery stays best-effort (DIFF-7).

## Security, permissions, and data consistency

All **Low / positive**:
- **SEC-1 (authorization):** `User.pendingEmailChange` owner-only (anon/non-owner → null); tested.
- **SEC-2 (workspace-isolation):** account-scoped; all mutations caller-scoped; confirm derives userId from the token's row only.
- **SEC-3 (csrf-session-token):** confirm token (HMAC/TOKEN_SECRET, 24-char/144-bit) + cancel token (independent HMAC) stored only as hashes; raw appears once in the email link; confirm single-use via `consumeIfActive` (concurrent-confirm one-winner tested); all 4 mutations Fastify per-IP rate-limited.
- **SEC-4 (transaction):** confirm is atomic + safely ordered (lock user → uniqueness recheck → lock identity → consume → update users → update identity → revoke sessions); partial update that breaks login is impossible.
- **SEC-5 (data-consistency):** `auth_identities.providerAccountId` moved in lockstep with email (only the password identity; Google preserved); confirmed-email body with the cancel-token URL encrypted at rest.
- **SEC-6 (validation):** newEmail normalized + format + max-254 + same-as-current + uniqueness at request & confirm; tokens format-validated before any DB lookup (no malformed-token enumeration probes).

## Recommended action plan

1. **Must fix before production:** none.
2. **Should fix soon:** **DIFF-2** — decide on the cancellation-notification email (implement on both cancel paths or drop from spec — task 07 already calls it optional); add the **activity_log-absence + structured-log content/redaction assertions** (AC9/task 08, currently correctness-by-construction).
3. **Nice to have:** CQ-1 (distinct cancel dev secret), CQ-2 (`EMAIL_ALREADY_IN_USE` on confirm-time unique violation), CQ-3 (short-circuit malformed cancel tokens), CQ-4 (drop collision retry), CQ-5 (remove redundant `isNotNull`); dedupe token regexes; add per-IP daily rate-limit + dashboard helper tests + OLD-email-reset-no-longer-resolves test.
4. **Spec/documentation updates:** DIFF-1 (inline-editable field), **DIFF-3 (reconcile AC11/task 09 to "Google tab" — the hint exists there)**, DIFF-4 (random cancel token + hash), DIFF-5 (GraphQL `cancelEmailChangeByToken` + dashboard landing, not REST), DIFF-6 (error codes), DIFF-7 (enqueue transactionality), and re-scope/remove the "deactivated user account rejected" clause (no account-level deactivation state exists).

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **DIFF-2:** Is the informational email to the new address on cancellation required (spec §Resolver step 4 / State Transitions), or was task 07's "optional" downgrade final? The implementation sends none.
2. **Deactivated-user clause:** the spec says "email change on a deactivated user account is rejected (UNAUTHENTICATED)," but `users` has no account-level deactivation column (deactivation is workspace-membership-scoped). Remove the clause, or does a future account-deactivation feature need to gate these mutations?
3. **DIFF-7:** Should the request enqueue be transactional (current — a transient render failure blocks the request) or best-effort-with-swallow like `request-password-reset`?
