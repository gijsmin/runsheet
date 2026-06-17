# Validation: 0011 - Password Reset and Password Change

Source spec: `./docs/specs/0011-password-reset-and-password-change.md`
Task dir: `./docs/tasks/0011-password-reset-and-password-change/` (01–11)

## Status

- Implementation status: **Complete**
- Confidence: **High**
- Risk level: **Medium** (one verified timing-based enumeration gap)

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `password-reset.integration.test.ts`, `rate-limit.test.ts`, `password-reset-token.test.ts`. Token handling, single-use/replay safety, session revocation, and redaction are correct. Two real items: a **timing side-channel** in `requestPasswordReset` (SEC-1, confirmed Medium) and **missing repo-level tests** the task required. Plus two dead-code carryovers (collapse-window config; the no-op `signOutOtherSessions` flag — owner-decided to remove).

## Scope reviewed

`schema/password-resets.ts`, `password-resets.repo.ts`, `auth-identities.repo.ts` (password methods), `auth-sessions.repo.ts` (revokeAllForUser*); backend `auth/mutations/{request-password-reset,reset-password,change-password}.ts`, `helpers/{password-reset-token,action-token,security-email}.ts`, `constants.ts`; `email/outbox/enqueue.ts`; `core/http/rate-limit.ts`; `app/config/auth.ts`; `packages/validation/auth.ts`; `observability/redaction.ts`; `packages/email/{definitions,build-url,constants}.ts`; `schema/auth.schema.graphql`; dashboard forgot/reset routes + password tab; tests above.

## Spec/task implementation matrix

| Item | Status | Evidence | Notes |
|---|---|---|---|
| AC3/Task01: `password_resets` table (columns/indexes/CHECK) | Implemented | `schema/password-resets.ts:14-41`; migration :429-439 | includes `requested_ip` (spec keeps it; task01 text said omit — spec wins) |
| AC4: server-generated token, HMAC-hashed, 24/24 chars | Implemented | `action-token.ts:12-23` (randomBytes(18).base64url; HMAC-SHA256 slice(0,24)) | raw only in encrypted email body |
| AC4: single-use + replay-safe + expiry consume | Implemented | `password-resets.repo.ts:62-78` conditional UPDATE; consumed in one tx | `gt(expiresAt, usedAt)` → expires_at==now is expired |
| AC4: superseded on new request (one active/user) | Implemented | `request-password-reset.ts:55-65` lock+supersede+create; partial unique index | collapse-window NOT implemented (DIFF-2/CQ-1) |
| AC5: requestPasswordReset hides existence (response) | Implemented | unknown → `{success:true}` no enqueue; known failure swallowed | **timing** not equalized (SEC-1) |
| AC5: rate-limited | Implemented | `rate-limit.ts:13-43`; tested | |
| AC6: resetPassword atomic consume+update+revoke-all, no auto-login, clears cookies | Implemented | `reset-password.ts:25-81` | |
| AC7: changePassword re-checks current, revokes non-current, keeps current | Implemented | `change-password.ts:16-73` | `signOutOtherSessions` read but never gates (DIFF-1/CQ-2) |
| AC8: no raw tokens/URLs/hashes/passwords logged or persisted plaintext | Implemented | `redaction.ts:7-50`; body encrypted when containsTokenUrl | |
| AC2: reset email uses encrypted outbox content | Implemented | `definitions.ts:47-56` forgot_password containsTokenUrl:true | |
| AC9: dashboard real mutations + Password tab | Implemented | forgot/reset routes (`?token=`); password tab | reset link `?token=` shape (task05 path shape outdated) |
| changePassword error contract (INVALID_INPUT/INVALID_CREDENTIALS/UNAUTHENTICATED) | Implemented | `change-password.ts:21-41`; tests | |
| newPasswordSchema (8-128, ≥1 letter+digit, not whitespace, differs from current) | Implemented | `validation/auth.ts:12-24,95-104` | |
| token input length 16-128 (spec) | **Different** | impl = exactly-24 base64url regex | stricter/correct; spec value outdated (DIFF-3) |
| No workspace activity rows | Implemented | no recordActivity in any of the 3 mutations | |
| Repo-level tests for password_resets | **Missing** | only indirect via API integration test | task 01 required dedicated repo tests |
| expires_at == now treated as expired (explicit test) | **Missing** | logic correct (`gt`); integration uses now-1000ms | spec L492 requires the boundary case |

## Implementation vs spec differences

- **DIFF-4 (*verified*, implementation likely wrong) — No timing parity for unknown accounts.** Spec L226 requires comparable/minimum-latency work; unknown accounts return after one indexed SELECT while known accounts run argon2id + a DB transaction + email render → measurable latency delta defeats the enumeration defense (response shape is safe). Tracked as **SEC-1**.
- **DIFF-1 — `signOutOtherSessions` is a no-op** (backend always revokes non-current). Matches the spec's final decision, but the flag is still plumbed through SDL/validation/form/UI. **Owner decision (2026-06-17): remove the flag** end-to-end (CQ-2) and keep always-revoke. *(Coordinates with 0012 CQ1.)*
- **DIFF-2 — Forgot-password collapse window not implemented;** every request supersedes + enqueues. `MAIL_FORGOT_PASSWORD_COLLAPSE_SECONDS`/`forgotPasswordCollapseSeconds` are dead config (CQ-1). Matches the spec's primary "rotate active token" decision; the task-described collapse window contradicts it. *Spec/task outdated* — drop the collapse-window requirement, wire or remove the config.
- **DIFF-3 — Reset token = exactly 24 base64url chars** (spec said 16-128). *Spec outdated* — implementation is stricter/correct.

## Code quality findings

### Critical / High — none.

### Low
- **CQ-1 (dead-code) — `MAIL_FORGOT_PASSWORD_COLLAPSE_SECONDS` / `forgotPasswordCollapseSeconds` never consumed** (`constants.ts:29`; `config.ts:35,140`; only a barrel re-export + a test fixture). Misleads readers into thinking reset-request collapse is enforced. **Rec:** wire it into the intended dedupe path or remove it; reconcile with DIFF-2. Small change.
- **CQ-2 (dead-code) — `signOutOtherSessions` plumbed end-to-end with no effect** (SDL/validation/form/checkbox/variables). **Rec (owner-confirmed): remove** it from `auth.schema.graphql:25`, `validation/auth.ts:93`, `password-change-form.ts`, `password-tab.tsx`; run codegen; keep always-revoke. Small change.
- **CQ-3 (error-handling) — Malformed reset token surfaces Zod issue details** (`details:{issues}`, `path:['token']`) instead of the curated generic invalid-link message used for DB-rejected tokens. Same `INVALID_INPUT` code, so the contract holds; only malformed input (no enumeration). `validation.ts:25-33`. **Rec:** optionally re-emit the generic message for token-shape failures. Small change.
- **CQ-4 (readability) — `revokeAllForUser` creates its own `now`** inside the reset tx instead of accepting the caller's `now` (slight timestamp skew within one tx; cosmetic). `auth-sessions.repo.ts:113-121`. **Rec:** accept an optional `now`. Small change.

## Test coverage findings

- **Existing:** `password-reset.integration.test.ts` (known/unknown request, supersede, exactly-one-email, valid reset revokes all sessions, missing/too-long/expired/used/superseded → INVALID_INPUT, weak password, changePassword keeps current + revokes others, `signOutOtherSessions:false` still revokes, wrong-current → INVALID_CREDENTIALS, no-identity → INVALID_INPUT); `rate-limit.test.ts`; `password-reset-token.test.ts`; dashboard form tests.
- **Missing (task-required):** dedicated **packages/database repo tests for `password_resets`** (insert/findByTokenHash/supersede/markUsed valid+expired+used+superseded); **`expires_at == now`** boundary; **concurrent token consume** (two requests, one wins); **concurrent reset requests** leave exactly one active row; **enqueue/render failure rolls back the reset row** and still returns generic success; resetPassword **identity-missing** + **identical-new-password** rollback paths; **misleading-but-present operationName** rate-limit case; **redaction unit test** for reset/change sensitive fields.
- **Weak:** the `missing` it.each uses a no-DB-row token and `too-long`(25) fails at schema, so the malformed-vs-DB-rejection distinction isn't separated; reset-success test doesn't assert cookies were cleared.
- **Recommended:** the repo-level + boundary + concurrency + failure-rollback + redaction cases above.

## Dead code and duplication

- Dead: collapse-window config (CQ-1); `signOutOtherSessions` flag (CQ-2, remove).

## Readability, comments, and JSDoc

- If `signOutOtherSessions` is kept (it won't be), the resolver should document the intentional ignore; per the remove decision, this is moot.

## Security, permissions, and data consistency

- **SEC-1 (authentication) — Medium, *verified*; OWNER DECISION 2026-06-17: fix now (do-now).** `requestPasswordReset` is enumeration-safe in response shape but not in timing: unknown emails return after one SELECT; known emails run argon2id-class work + a DB tx + email render, a measurable delta defeating the spec-mandated defense (L226). `request-password-reset.ts:32-39` vs `48-74`. **Fix (do now):** add comparable latency on the unknown-account path by mirroring the login flow's existing dummy-argon2 verify (the pattern already exists in the codebase, so the fix is cheap and low-risk), and add a test asserting the unknown path performs the dummy hash. Rate limiting remains a defense-in-depth layer, not the primary mitigation. Update spec §226 to document the implemented parity. *Verified confirmed. (Code fix lands as a separate change; this pass remains validation-only.)*
- **SEC-2 (workspace-isolation) — Low:** all session/password mutations scoped to the acting user; no cross-user/cross-workspace exposure.
- **SEC-3 (validation) — Low/positive:** resetPassword validates new password before consuming the token; identical-password + identity-missing checks inside the tx roll back `used_at`; single-use via conditional UPDATE; raw token only in the encrypted email body.

## Recommended action plan

1. **Must fix (do now, owner decision 2026-06-17):** **SEC-1** — add the dummy-argon2 timing-parity on the unknown-account path of `requestPasswordReset` (mirror the login flow) + a test. Cheap, low-risk, closes the account-enumeration side channel.
2. **Should fix soon:** add the **packages/database repo-level tests** for `password_resets` (+ `expires_at==now` boundary, concurrency, enqueue-failure rollback) — the task explicitly required them; **remove `signOutOtherSessions`** end-to-end (owner decision, CQ-2).
3. **Nice to have:** CQ-1 (remove/wire collapse-window config), CQ-3 (curated malformed-token message), CQ-4 (`now` threading), redaction + misleading-operationName tests.
4. **Spec/documentation updates:** DIFF-2 (drop collapse-window from tasks; reconcile config), DIFF-3 (token = exactly 24 chars), DIFF-1 (flag removed), reset link `?token=` shape (task05).

## Open questions for Gijs

_Resolved 2026-06-17:_ **SEC-1 timing-enumeration is a fix-now item** — implement the dummy-argon2 parity on the unknown-account path (mirror login) + a test. (Code change lands separately; this pass stays validation-only.) No open questions remain for 0011.
