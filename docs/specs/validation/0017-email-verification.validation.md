# Validation: 0017 - Email Verification

Source spec: `./docs/specs/0017-email-verification.md`
Task dir: `./docs/tasks/0017-email-verification/` (00–08)

## Status

- Implementation status: **Mostly complete**
- Confidence: **High**
- Risk level: **Medium**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `email-verification.integration.test.ts`, `rate-limit.test.ts`, token helper tests; dashboard landing-state tests. Token mechanism, single-use/replay safety, idempotency, register auto-send + best-effort rollback, and the no-active-token-without-outbox invariant are all correct. The Medium risk comes from a **product gap + a false-invariant code comment**: the Profile-tab resend UI was removed, leaving the backend `requestEmailVerification` mutation **orphaned** and unverified-signed-in users with **no in-app verification path**, while a code comment asserts login gates on verification (it does not). Several spec-required rate-limit/rollback tests are missing.

## Scope reviewed

`schema/email-verifications.ts`, `email-verifications.repo.ts`, `users.repo.ts` (markEmailVerifiedIfNull/lockById); backend `auth/helpers/{email-verification,email-verification-token,action-token,security-email}.ts`, `mutations/{request-email-verification,verify-email,register}.ts`, `constants.ts`; `core/http/rate-limit.ts`; `email/outbox/enqueue.ts`, `preferences/catalog.ts`; `auth.schema.graphql`/`user.schema.graphql`; `packages/email/{build-url,definitions}.ts`; `app/config/auth.ts`; `observability/redaction.ts`; dashboard `routes/_auth/verify-email.tsx`, `modules/auth/lib/verify-email-landing-state.ts`, `modules/account/components/{email-field,profile-tab}.tsx`, `graphql/{fragments/user,mutations/verify-email}`; `i18n/{account,auth}.ts`; tests above.

## Spec/task implementation matrix

| Item | Status | Evidence | Notes |
|---|---|---|---|
| AC1: `users.email_verified_at` nullable | Implemented | migration :497 | |
| AC2: `email_verifications` table (columns/indexes/CHECK) | Implemented | migration :237-249,704-706; `schema/email-verifications.ts:32-42` | 3 indexes + check |
| AC3: request/verify mutations w/ auth/validation/rate-limit + privacy-safe payload | Implemented | `request-email-verification.ts:24`; `verify-email.ts:76` | verify-submit IP throttle at HTTP preHandler |
| AC4: all invalid token classes → generic INVALID_INPUT | Implemented | `verify-email.ts:19-44` (`throwInvalidLink()`); integration matrix | strong enumeration safety |
| AC5: uses `system.email_verification.v1` outbox; no active token without enqueued row | Implemented | `security-email.ts:88-113`; `definitions.ts:68-76` (critical + containsTokenUrl); `catalog.ts:64-70` mandatory; same-tx insert+enqueue | mandatory ⇒ enqueue can't skip |
| AC6: Verified badge when set AND Send-verification button when null | **Partial** | `email-field.tsx:74-88` renders the green badge; **no "Not verified" hint, no resend button, no hook** | resend half removed (DIFF-1) |
| AC7: public `/verify-email?token=...` route, anon+signed-in, valid/invalid states | Implemented | `verify-email.tsx:46-57`; landing-state | also branches to email-change confirm (0023) |
| AC8: register commits user/session first, then best-effort token+outbox; failure doesn't roll back registration | Implemented | `register.ts:44-120` (separate tx in try/catch) | registration rows `requestedIp:null` |
| AC9: no activity rows; structured logs | Implemented | logs only; test:189 asserts 0 activity | |
| AC10: no new permission keys | Implemented | caller/token-scoped | |
| AC11: copy under `account.profile.verified.*` + `auth.verify.*` | **Partial** | `auth.ts:143-165` complete; `account.ts:67-70` only badge keys | resend keys removed (DIFF-1) |
| AC12: tasks aligned | **Different** | task 06 mandates resend CTA+hook+keys (removed); stale migration/.env paths | DIFF-1/DIFF-2 |
| Token mechanism (18B → 24 base64url; HMAC-SHA256 24-char hash) | Implemented | `action-token.ts:12-23` | shared w/ email-change + password-reset |
| verifyEmail idempotency (already-verified keeps timestamp) | Implemented | `verify-email.ts:46-52`; `users.repo.ts:121-140` | tested |
| Resend supersedes prior; serialized | Implemented | `email-verification.ts:43-51` (lock + supersede) | |
| Per-user resend bucket excludes registration rows | Implemented | `email-verifications.repo.ts` `isNotNull(requestedIp)` | DIFF-3 (intentional) |

## Implementation vs spec differences

- **DIFF-1 (*needs product decision*) — Profile-tab resend UI removed; backend mutation orphaned.** Spec AC6/UI Notes/task 06 require a "Not verified" hint + "Send verification email" button calling `requestEmailVerification`; none exist (no hook/document; i18n keys removed). The `EmailField` docstring justifies this with "sign-in already requires a verified email" — but `login.ts` does **not** gate on `emailVerifiedAt`, and register/existing users start NULL, so unverified signed-in users are reachable with **no in-app verification path**. Spec Non-Goals explicitly say login is NOT gated. *See Open Q / CQ-1.*
- **DIFF-2 — Stale paths.** Spec references `apps/api/src/db/migrations/0005_...` and `apps/api/.env.example`; actual: squashed `packages/database/migrations/0000_breezy_siren.sql` + root `.env.example`. *Spec outdated.*
- **DIFF-3 — Per-user resend bucket excludes registration-created rows** (`isNotNull(requestedIp)`). *Both acceptable* — sensible (registration shouldn't consume the manual resend quota); add a one-line spec note.

## Code quality findings

### Critical / High — none.

### Medium
- **CQ-1 (readability, *verified*) — `EmailField` docstring asserts a guarantee the backend does not enforce.** It states "sign-in already requires a verified email, so `viewer.emailVerifiedAt` is always set." `login.ts` has no `emailVerifiedAt` check; register + existing users start NULL. `email-field.tsx:30-37`. **Impact:** misleads maintainers about a security/UX invariant; the badge silently disappears for the (reachable) unverified state with no fallback, and the false premise could justify dropping the null-guard. **Rec:** make the comment accurate (login is NOT gated; unverified is reachable), OR implement login gating + update spec Non-Goals. Pair with DIFF-1. Small change.

### Low
- **CQ-2 (dead-code) — `requestEmailVerification` has no dashboard caller** after the resend UI removal (no hook/document/reference). The backend mutation, rate-limit buckets, locks, and tests remain. `request-email-verification.ts`. **Rec:** resolve via DIFF-1 — restore the UI (preferred per spec) or document why the mutation is intentionally retained. Small change.
- **CQ-3 (duplication) — `verifyEmail` duplicates expiry/consumed/superseded checks** before and inside the tx (`verify-email.ts:26-31` vs `consumeIfActive`). Correct (atomic update is authoritative). **Rec:** acceptable as fast-fail; add a comment naming `consumeIfActive` as the source of truth. Small change.
- **CQ-4 (naming) — Repo method names differ from task 02** (`create`/`createIgnoringTokenHashConflict`/`supersedeActiveForUser`/`findByTokenHash` vs `insert`/`supersedeForUser`/`findByHash`). Functionally equivalent/clearer. *Doc drift.*

## Test coverage findings

- **Existing:** `email-verification.integration.test.ts` (register auto-send, resend supersede + 2 outbox rows, already-verified no-op, anon/signed-in verify, invalid-token matrix, replay); `rate-limit.test.ts` (per-minute HTTP + separate hourly verify bucket); token helper tests; dashboard landing-state + search tests; redaction tests.
- **Missing (spec/task-required):** **per-user (5/hr) and per-IP (20/hr) resend-bucket RATE_LIMITED** (resolver-level DB counts — not covered by the per-minute HTTP test); **`requestEmailVerification` enqueue-failure rollback** (no-active-token invariant — task 08 required); **register enqueue-failure** (registration succeeds, no active token); concurrent resend (one active row); concurrent verify (one winner); token-hash collision retry; auth rate-limit detector unit assertion for the operation/field names.
- **Weak:** Profile-tab resend helper tests absent (consistent with the removed UI); `email-verification.test.ts` covers only the firstName fallback.
- **Recommended:** the resend-bucket + enqueue-failure + concurrency + collision tests above; restore Profile-tab tests if the resend UI returns.

## Dead code and duplication

- Dead-ish: orphaned `requestEmailVerification` (CQ-2). Duplication: pre-tx vs in-tx verify checks (CQ-3, acceptable).

## Readability, comments, and JSDoc

- `email-field.tsx:30-37` — remove/correct the false login-gating comment (CQ-1).
- `email-verifications.repo.ts:91-107` — document the `isNotNull(requestedIp)` filter (registration rows intentionally excluded from the manual resend bucket).

## Security, permissions, and data consistency

All **Low / positive**:
- **SEC-1 (authorization):** `verifyEmail` returns the user only when `ctx.user?.id` matches the token's user; anon/mismatch → `user:null`. Token proves email control, never authorizes profile read.
- **SEC-2 (race-condition):** single-use via atomic `consumeIfActive` (consumed/superseded/expiry) under a user-row lock; partial unique index enforces one active row. (Concurrent-consume one-winner not tested.)
- **SEC-3 (data-consistency):** no-active-token-without-outbox invariant holds (mandatory template ⇒ enqueue can't skip; same-tx insert+enqueue; failure rolls back the token row).
- **SEC-4 (validation):** token strictly validated `^[A-Za-z0-9_-]{24}$` before hashing; stored only as 24-char HMAC; raw URL encrypted in the outbox body; redaction covers all token aliases.
- **SEC-5 (workspace-isolation):** N/A by design (user-scoped, token-proven; no activity rows).

## Recommended action plan

1. **Must fix before production:** **DIFF-1 / CQ-1** — resolve the removed resend UI: either (a) restore the "Not verified" hint + "Send verification email" button + hook + i18n keys (the still-live backend mutation), or (b) implement login gating and update spec 0017 Non-Goals. Either way, **remove the false-invariant `EmailField` docstring**. *(Decision needed — see Open Q.)*
2. **Should fix soon:** add the missing backend tests (per-user 5/hr + per-IP 20/hr resend buckets, `requestEmailVerification` enqueue-failure rollback, register enqueue-failure, concurrent resend/verify, collision retry); CQ-2 (re-wire or document the orphaned mutation).
3. **Nice to have:** CQ-3 (comment `consumeIfActive` as authoritative), document the `isNotNull(requestedIp)` filter, strengthen firstName-fallback coverage.
4. **Spec/documentation updates:** DIFF-2 (migration/.env paths), DIFF-3 (resend bucket excludes registration), task 02 repo method names; reconcile AC6/AC11/UI Notes with the DIFF-1 decision.

## Open questions for Gijs

1. **Is email verification meant to be required at sign-in?** `login.ts` does not gate on `emailVerifiedAt`, yet the `EmailField` docstring claims it does, and the spec lists login-gating as a Non-Goal. The answer drives DIFF-1: (a) restore the resend UI (keeps the Non-Goal), or (b) add login gating + amend the spec.
2. **Was the Profile-tab "Send verification email" affordance removed deliberately** (e.g. by a later change) or is it an unintended regression of AC6/AC11? The backend mutation + tests were kept, suggesting deliberate-but-undocumented removal.
3. **Should the orphaned `requestEmailVerification` mutation stay exposed** if no product surface calls it (API consumers / future re-enable), or be removed?
