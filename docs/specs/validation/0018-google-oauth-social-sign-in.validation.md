# Validation: 0018 - Google OAuth Social Sign-in

Source spec: `./docs/specs/0018-google-oauth-social-sign-in.md`
Task dir: `./docs/tasks/0018-google-oauth-social-sign-in/` (00–12)

## Status

- Implementation status: **Complete**
- Confidence: **High**
- Risk level: **Medium** (security implementation is strong; the risk is a **major test-coverage gap** on the security-critical routes/flows)

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `disconnect-google-identity.integration.test.ts`; strong unit tests for token verification, state, SSRF. The OAuth security model is **correctly and thoroughly implemented** (single-use encrypted state, ID-token validation, sub-only identity lookup, no email-merge, SSRF-hardened avatar import, self-lockout protection). The Medium risk is that the **start/callback REST routes and the three callback flows have no HTTP integration coverage** (CQ-1, confirmed) — the highest-risk paths (state replay, cookie-clear-on-failure, no-merge, invitation invariants) are exercised only by single happy-path unit tests with mocked repos.

## Scope reviewed

`auth/oauth/*` (state, cookie, google-token, google-client, sign-in-flow, link-flow, invitation-accept-flow, flows, oauth-claims, oauth-email-effects, oauth-logging, redirects, avatar-import, types), `routes/{google-oauth-start,google-oauth-callback,routes}.ts`, `mutations/disconnect-google-identity.ts`, `users/fields.ts`; `auth.schema.graphql`/`user.schema.graphql`; `app/config/{google-oauth,auth}.ts`; `schema/oauth-states.ts` + `repositories/{oauth-states,auth-identities,workspace-memberships/role-assignments}.repo.ts`; `packages/validation/errors.ts`; `packages/email/registry.ts` + `catalog.ts`; dashboard `google-oauth-button.tsx`, login/register/invite buttons, `account/google-tab.tsx`, `lib/{google-oauth-url,safe-next}.ts`, `oauth-error.tsx`; tests above; `.env.example`; `docs/dev/auth.md`.

## Spec/task implementation matrix

AC1–AC16 + schema/error/log rows **Implemented**; the route/flow negative-test row is **Missing**. Highlights:

| Item | Status | Evidence |
|---|---|---|
| AC1/AC2: exactly two REST routes; no GraphQL start/sign-in | Implemented | `routes.ts:20-21`; only `disconnectGoogleIdentity` in SDL |
| AC3: state server-side, short-lived, atomically single-use | Implemented | `oauth-states.repo.ts:54-71` (`consumeByStateHash` conditional UPDATE); consumed before code exchange |
| AC4: OAuth cookie attrs + cleared on success/failure | Implemented | `cookie.ts:21-32` (HttpOnly/Secure/SameSite=Lax/scoped path); cleared on every fail path |
| AC5: ID token fully validated (sig/iss/aud/azp/nonce/exp/iat/sub/email/verified) | Implemented | `google-token.ts:22-66`; `oauth-claims.ts` asserts emailVerified for create/link |
| AC6: providerAccountId = sub; email never the identity key | Implemented | all flows look up by `{provider:'google', providerAccountId: sub}` |
| AC7: unauthenticated callback never merges into existing password account | Implemented | `sign-in-flow.ts:51-57` throws `GOOGLE_IDENTITY_ALREADY_LINKED`; no identity created |
| AC8: signed-in link enforces verified matching email + duplicate protection | Implemented | `link-flow.ts:32-75` |
| AC9: invitation accept enforces normalized email match | Implemented | `invitation-accept-flow.ts:42-47` |
| AC10: disconnect prevents last-identity + sole-owner-no-password lockout | Implemented | `disconnect-google-identity.ts:26-39,97-125` (excludes deactivated workspaces) |
| AC12: avatar import best-effort, post-tx, SSRF-aware, server-side putObject | Implemented | `avatar-import.ts` (host allowlist + DNS private-range + redirect re-validation + size caps + magic-byte MIME) |
| AC14: link/unlink security emails | Implemented | `security-email.ts:229,260`; `catalog.ts:95,105` mandatory | linked-email enqueue has no integration assertion (CQ-5) |
| oauth_states schema + User.googleIdentity owner-only + error codes + redacted logs | Implemented | `schema/oauth-states.ts`; `users/fields.ts:13-25`; `errors.ts:14-18`; `oauth-logging.ts` |
| Required route/flow negative tests (task 04/05/10/11) | **Missing** | no integration test hits start/callback; flows have 1 happy unit case each (CQ-1) |

## Implementation vs spec differences

All **non-defects**:
- **DIFF-1 — Existing-password-no-Google-identity case lands on generic `/oauth-error?reason=failed`**, not `/login` with "sign in first, then connect Google" copy. *Both acceptable* (no merge; copy stays generic) — see Open Q.
- **DIFF-2 — Squashed migration + split flow files** (`sign-in-flow`/`link-flow`/`invitation-accept-flow` + thin dispatcher) vs spec's `0006_...` + single `flows.ts`. *Spec/task outdated.*
- **DIFF-3 — Verified Google email initializes `users.email_verified_at`** (sign-up sets it; link uses `markEmailVerifiedIfNull`). *Both acceptable* — implementation made the decision the spec left open under "0017 coordination"; record it. See Open Q.
- **DIFF-4 — Account-tab link path `/workspaces?account=google`** (spec example said `/account?...`). *Both acceptable* — internally consistent.

## Code quality findings

### Critical — none.

### High
- **CQ-1 (test-coverage, *verified*) — No integration tests for OAuth start/callback routes or end-to-end flows.** The two REST routes + three callback flows have **no HTTP coverage**; the spec Test Plan + tasks 04/05/10/11 explicitly required: start creates state row + cookie; callback consumes once + replay fails; missing/expired/malformed cookie + state mismatch all fail and clear cookie; `intent=link` rejects without session; flow negatives (unverified email, existing-password no-merge, email mismatch, sub-on-other-user, duplicate identity, invitation expired/revoked/already-accepted/mismatch). Flow files have only one happy-path unit test each with **fully mocked repos**; `auth.integration.test.ts` has zero OAuth tests. **Evidence:** grep shows no test imports the route plugins. **Impact:** regressions in state-consume atomicity, cookie-clear-on-failure, link session re-validation, no-merge guard, and invitation invariants — the highest-risk security paths — would not be caught. **Rec:** add `google-oauth-{start,callback}.integration.test.ts` using the verifier's injectable `getKey` + a local JWKS to drive full flows without hitting Google. Medium refactor. *(Note: `disconnectGoogleIdentity` IS well integration-tested — outside this finding.)*

### Medium
- **CQ-2 (test-coverage, *verified*) — `oauth-states` repo has no integration test** (task 03 required `consumeByStateHash` single-use/missing/expired). The core replay-protection invariant rests entirely on the conditional UPDATE; a dropped `isNull(consumedAt)`/`gt(expiresAt)` would silently break single-use with no failing test. **Rec:** add the repo integration test. Small change.
- **CQ-3 (test-coverage, *verified*) — Avatar import unit test covers only 3 SSRF cases;** the success path + size-cap (the most security-relevant non-SSRF logic) + MIME/timeout/storage-failure branches + the avatar-import integration test (task 07) are unexercised. **Rec:** add success + size-cap + MIME-reject + timeout + storage-failure cases and an integration test asserting `users.avatar_file_id` is set. Small change.

### Low
- **CQ-4 (test-coverage) — `cookie.test.ts` + `redirects.test.ts` assert one trivial fact each.** No cookie encrypt→decrypt round-trip / expiry / malformed-payload tests; `sanitizeRedirectPath` (the security-critical safe-next parser) is untested on the API side. **Rec:** add round-trip + expiry + tampered cookie tests and `sanitizeRedirectPath` accept/reject table tests. Small change.
- **CQ-5 (test-coverage) — Link/sign-up `system.google_identity_linked.v1` email is never asserted** (only the disconnect/unlinked email is). A regression dropping the mandatory linked notification would pass CI. **Rec:** assert exactly one linked email per new sign-up/link/invitation, zero on idempotent same-sub link. Small change.
- **CQ-6 (readability) — `toAvatarFailureReason` can log a near-raw `err.message.slice(0,80)`** for third-party errors instead of the documented coarse enum. `avatar-import.ts:233-236`. No secret leak (URL never included), but not strictly coarse. **Rec:** map known tokens to the enum, bucket the rest to `unknown`. Small change.
- **CQ-7 (dead-code) — `User.googleIdentity` email fallback `identity.email ?? ctx.user.email` is unreachable** (all Google rows created with non-null email). `users/fields.ts:22`. **Rec:** drop the fallback or comment why. Small change.

## Test coverage findings

- **Existing (strong unit):** `google-token.test.ts` (valid + multi-aud/azp + wrong issuer/audience/azp/nonce + missing sub/email + bad iat, local JWKS); `state.test.ts`; `avatar-import.test.ts` (3 SSRF); `disconnect-google-identity.integration.test.ts` (4 cases); `logging-redaction.test.ts`; `csrf.test.ts`; dashboard `google-oauth-url.test.ts`, `google-disconnect-error-map.test.ts`.
- **Missing:** the route/flow integration matrix (CQ-1), `oauth-states` repo test (CQ-2), avatar-import success/size/MIME/timeout/storage + integration (CQ-3), API-side `sanitizeRedirectPath` + cookie round-trip/expiry (CQ-4), linked-email enqueue assertion (CQ-5).
- **Weak:** flow unit tests fully mock repos + `db.transaction`, asserting one happy case — they don't exercise the negative branches that are the flows' security value.
- **Recommended:** the JWKS-injected route/flow integration tests; the `oauth-states` single-use test; expanded avatar-import + integration; API safe-next + cookie tests; linked-email assertions.

## Dead code and duplication

- Dead: unreachable `User.googleIdentity` email fallback (CQ-7); unused `OAuthFailureReason` members `'disabled'`/`'unexpected'` (`types.ts:20-32`) — remove or leave as harmless future-proofing.

## Readability, comments, and JSDoc

- `avatar-import.ts:233-236` — map failure reasons to the coarse enum (CQ-6).
- `google-oauth-callback.ts:92-100` — add a comment explaining the two-step nonce binding (token-nonce==cookie-nonce + DB-nonce-hash==hash(cookie-nonce) transitively binds the ID token to the consumed state row).

## Security, permissions, and data consistency

All **Low / positive** (implementation is the strength here):
- **SEC-1 (csrf-session-token):** server-side single-use state (atomic UPDATE), encrypted HttpOnly cookie w/ PKCE verifier + nonce, timing-safe compare, nonce double-binding, GET routes excluded from the 0021 header. *Add the integration tests (CQ-1/CQ-2) to lock the replay invariant.*
- **SEC-2 (workspace-isolation):** account-takeover-via-email prevented — unauthenticated callback never links/signs into an existing password account by email; lookup is by `sub` only.
- **SEC-3 (authorization):** disconnect self-lockout guards (last-identity + sole-owner-no-password); sole-owner detection uses the seeded Owner role, excludes deactivated workspaces.
- **SEC-4 (validation):** raw state/nonce/PKCE/sub/id_token never persisted/logged; providerAccountId logged only as HMAC; callback `code`/`state` stripped from logs; `GOOGLE_CLIENT_SECRET` in redaction allowlist.
- **SEC-5 (external-access):** avatar SSRF posture is strong (https-only, host allowlist, DNS private-range incl. IPv4-mapped IPv6, per-redirect re-validation + cap, byte caps, magic-byte MIME).
- **SEC-6 (transaction):** identity writes + mandatory security-email enqueue co-transactional; avatar import + publish post-commit best-effort.

## Recommended action plan

1. **Must fix before production:** **CQ-1** — add OAuth start/callback + flow integration tests (JWKS-injected) covering replay, cookie-clear-on-failure, `intent=link` session enforcement, no-merge, email mismatch, duplicate identity, invitation expiry/revoke/already-accepted/mismatch. These are the highest-risk security paths and are currently uncovered end-to-end.
2. **Should fix soon:** CQ-2 (`oauth-states` single-use repo test), CQ-3 (avatar-import success/size/MIME/timeout/storage + integration), CQ-5 (assert linked-email enqueue).
3. **Nice to have:** CQ-4 (API safe-next + cookie tests), CQ-6 (coarse failure-reason enum), CQ-7 (remove dead fallback), drop unused `OAuthFailureReason` members; DIFF-1 (friendlier `/login` redirect).
4. **Spec/documentation updates:** DIFF-2 (paths/migration/split flows/dashboard path), DIFF-3 (verified-Google-email initializes `email_verified_at`), DIFF-1 (generic `/oauth-error` landing for existing-account case).

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **DIFF-1:** Is the generic `/oauth-error?reason=failed` landing acceptable for the "existing password account, no Google identity" case, or should it redirect to `/login` with the specific "sign in with your password, then connect Google" guidance? (No security difference — UX choice.)
2. **DIFF-3:** Should a verified Google email initialize `users.email_verified_at` (current behavior) for accounts that later add a password, or should Google verification remain a separate provider claim? (Spec left this open under "0017 coordination.")
3. Confirm the split `sign-in-flow`/`link-flow`/`invitation-accept-flow` + dispatcher is the intended final structure (so spec/task docs can be updated to match — coherent, just doc drift).
