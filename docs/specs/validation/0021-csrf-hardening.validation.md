# Validation: 0021 - CSRF Double-Submit Token Hardening

Source spec: `./docs/specs/0021-csrf-hardening.md`
Task dir: `./docs/tasks/0021-csrf-hardening/` (7 tasks)

## Status

- Implementation status: **Mostly complete** (deliberately landed in `report-only` mode)
- Confidence: **High**
- Risk level: **Low** (today) / **Medium** at the enforce-mode flip
- Declared spec status: `shipped-with-gaps`

Verification evidence (2026-06-17): `pnpm typecheck`/`lint` PASS; unit tests PASS incl. `apps/api/src/app/security/csrf.test.ts` and dashboard `lib/csrf.test.ts`; `apps/api` integration PASS incl. `auth.integration.test.ts` (CSRF cookie lifecycle), `build-app.integration.test.ts` (origin allow-list), `stripe-webhook.integration.test.ts` (raw-body + exemption).

The double-submit core is **cryptographically and structurally sound** (256-bit token, `timingSafeEqual`, correct cookie attributes, origin allow-list defense-in-depth, raw-body webhook preservation). `CSRF_MODE` is deliberately `report-only` per the spec's staged rollout — this is **spec-aligned, not a gap**. The substantive finding is an **undocumented third enforce-mode blocker**: `POST /email/unsubscribe` is origin-exempt but **not** CSRF-exempt and carries no token, so the enforce flip would 403 it (SEC1). The remaining items are spec-narrative drift (bootstrap is now *awaited*; report-only logs at *debug* not *warn*).

## Scope reviewed

- API: `apps/api/src/app/security/csrf.ts`; `apps/api/src/app/build-app.ts` (origin hook + CSRF preHandler wiring); `apps/api/src/modules/auth/routes/csrf.ts` (bootstrap); `helpers/cookies.ts` (rs_csrf); `helpers/{login,register,refresh,logout}.ts`, `mutations/google-oauth-callback.ts` (set/rotate/clear); `modules/billing/webhook.ts`; `modules/email/routes/unsubscribe.ts`
- Dashboard: `apps/dashboard/src/lib/csrf.ts` (parse/read/header/bootstrap), `lib/urql-client.ts` (header attach), `app/app.tsx` (csrfReady gate)
- Tests: `app/security/csrf.test.ts`, `auth.integration.test.ts`, `build-app.integration.test.ts`, `stripe-webhook.integration.test.ts`, dashboard `lib/csrf.test.ts`, `urql-client.test.ts`
- Docs: `docs/dev/auth.md`, `docs/dev/operating-manual.md`

## Spec/task implementation matrix

| Spec item / task | Status | Evidence | Notes |
|---|---|---|---|
| Task 01: docs amendments (auth.md + operating-manual) | Implemented | `auth.md:20-46,181-195`; `operating-manual.md:154,170-173,248-269,323` | Documents GET /auth/csrf, exemptions, empty prefix list, report-only-at-debug. |
| Task 02: GET /auth/csrf bootstrap + rs_csrf lifecycle (not stored server-side) | Implemented | `routes/csrf.ts:11-18`; `cookies.ts:36-49`; set/rotate at login/register/oauth/refresh; clear at logout/refresh-fail | Bootstrap sets only when absent (no rotation of existing). |
| Task 02 AC: cookie SameSite=Lax, Secure in prod, Path=/, not HttpOnly | Implemented | `cookies.ts:37-44`; `auth.integration.test.ts:109-119` | Matches spec exactly; non-HttpOnly intentional. |
| Task 03: CSRF middleware for unsafe methods, report-only | Implemented | `csrf.ts:67-101`; wired `build-app.ts:81` | `timingSafeEqual`; report-only logs+proceeds, enforce 403. |
| Task 03 AC: exact exemptions /auth/refresh, /auth/logout, /webhooks/stripe; empty prefix list | Implemented | `csrf.ts:8-13` (named `EXEMPT_EXACT_PATHS`); `csrf.test.ts:15-20` | Constant renamed (DIFF2). |
| Task 03 AC: CSRF_MODE code-level constant, report-only | Implemented | `csrf.ts:6`; `build-app.ts:81` | No env var (AC6). |
| Task 03 AC: /auth/refresh + /auth/logout still origin-checked | Implemented | `build-app.ts:57-80`; `auth.integration.test.ts:442-522` | Origin hook is separate, not bypassed by CSRF exemption. |
| Task 03 AC: OAuth GET not exempt; no /auth/oauth/ prefix | Implemented | `csrf.ts:13`; `csrf.test.ts:26-28` | Met (AC5). |
| Task 03 AC: Stripe raw-body compatible with CSRF layer | Implemented | `webhook.ts:16-23`; CSRF reads cookies/headers only; `stripe-webhook.integration.test.ts:56-89` | Met. |
| Task 04: backend tests | Implemented | `csrf.test.ts:1-302`; `auth.integration.test.ts:133-550`; `build-app`/`stripe-webhook` integration | Comprehensive; file names differ from task list (DIFF3). |
| Task 05: dashboard awaits /auth/csrf before anonymous POST; attaches X-CSRF-Token | Implemented | `app.tsx:35-49`; `urql-client.ts:56-58`; `csrf.ts:102-120` | Now **awaited** — better than spec closeout text (DIFF1). |
| Task 05: dashboard reads only rs_csrf | Implemented | `lib/csrf.ts:15-37` | Auth cookies stay HttpOnly server-side. |
| Task 05: preserve refresh-on-UNAUTHENTICATED | Implemented | `urql-client.ts:56-72` | CSRF header layered into `addAuthToOperation`. |
| Task 06: dashboard tests | Implemented | `lib/csrf.test.ts:18-216`; `urql-client.test.ts:10-46` | Gaps: no concurrency-dedupe test, no live-operation header-attach assertion. |
| Task 07: report-only rollout docs + QA + monitoring gate | Implemented | `tasks/0021/07-...md:14-113`; spec:38-111 | Two blockers documented; one now stale (DIFF1), a third undocumented (SEC1). |
| AC1: spec status `approved` | **Different** | spec:3-5 = `shipped-with-gaps`; `auth.md:22-23` says approved | Lifecycle evolution; reconcile auth.md (DIFF5). |
| AC2: GET /auth/csrf; dashboard awaits before anonymous POST | Implemented | `csrf.ts` route; `app.tsx:35-49` | Genuinely awaited now. |
| AC3: exact exemption list; prefix list exists+empty | Implemented | `csrf.ts:8-13`; `csrf.test.ts:15-20` | Satisfied. |
| AC4: refresh/logout CSRF-exempt but origin-checked | Implemented | `auth.md:60,71`; `auth.integration.test.ts:442-522` | Satisfied. |
| AC5: /auth/csrf not exempt; OAuth GET not exempt; no oauth prefix | Implemented | `csrf.test.ts:26-28`; `csrf.ts:13` | Satisfied. |
| AC6: CSRF_MODE code-level constant stays report-only | Implemented | `csrf.ts:6`; spec:213-214,402 | Satisfied. |
| AC7: webhook raw-body + awaited bootstrap + monitoring/QA | Implemented | `webhook.ts:16-23`; `app.tsx:35-49`; task 07 | Satisfied. |
| AC8: no new permission keys / domain-model changes | Implemented | no schema/permission files touched | Transport-only. |
| Activity Log: log auth.csrf_validation_failed with path/method/user_id/request_ip/csrf_mode | **Different** | `csrf.ts:81-91` logs path/method/has_cookie/has_header/has_origin/request_id/enforced | Omits user_id/request_ip/csrf_mode (privacy-conscious). DIFF6. |
| Telemetry: report-only emits warn | **Different** | `csrf.ts:80` debug in report-only, warn in enforce; spec:73 says warn | Deliberate anti-spam; docs updated. DIFF7. |

## Implementation vs spec differences

- **DIFF1 — Bootstrap is now *awaited* (better than spec).** Spec closeout (spec:81-97, task07:106-108) says `app.tsx` fires `ensureCsrfBootstrap` fire-and-forget, so an anonymous `AppBootstrap` POST could precede the cookie — listed as "blocker 1". Code: `app.tsx:35-49` **awaits** `ensureCsrfBootstrap` and renders `PendingState` until `csrfReady`; the router (which issues the POST) mounts only after. The edge no longer exists. **Assessment: spec outdated** (code better). Action: rewrite the closeout/blocker-1 narrative.
- **DIFF2 — `EXEMPT_PATHS` → `EXEMPT_EXACT_PATHS`.** Cosmetic rename (clearer alongside `EXEMPT_PREFIX_PATHS`). **Spec outdated** (optional).
- **DIFF3 — Test filenames differ.** Equivalent coverage in `csrf.test.ts` + `auth.integration.test.ts` (+ build-app/stripe-webhook). **Spec outdated** (optional).
- **DIFF4 — Integration harness still doesn't thread `x-csrf-token`.** `apps/api/test/helpers/graphql.ts` passes only a cookie header, so flipping to enforce would 403 the authenticated suite. **Both acceptable** — a valid, intentionally-deferred enforce blocker (harness must thread cookie+header before any enforce PR).
- **DIFF5 — Spec status `shipped-with-gaps`, but `auth.md:22` says `approved`.** **Spec outdated** — reconcile `auth.md`.
- **DIFF6 — Logged fields differ from spec.** Spec wants user_id/request_ip/csrf_mode; code logs has_cookie/has_header/has_origin/request_id/enforced (CSRF preHandler runs before auth context → no user_id; raw IP omitted for privacy; `enforced` conveys mode). **Both acceptable** — update the spec to the actual field set, or add `csrf_mode`/`request.ip` if the enforce-gate monitoring needs them.
- **DIFF7 — Report-only logs at *debug*, not *warn*.** Deliberate anti-spam (`csrf.ts:77-79`); `operating-manual.md:323` documents it. **Both acceptable** but it weakens the monitoring gate — the report-only window must run/aggregate at `LOG_LEVEL=debug` to observe failures. Update spec:73.

## Code quality findings

### Critical / High / Medium
None.

### Low

- **CQ1 — `ensureCsrfBootstrap` has a benign concurrent-first-call race.** Two simultaneous first calls (cookie absent, promise null) can both pass the cookie guard before either assigns `csrfBootstrapPromise`, issuing two `GET /auth/csrf` fetches. The in-flight dedupe only helps after one call sets the promise. **Evidence:** `lib/csrf.ts:102-120`. **Recommendation:** assign the promise synchronously before the await chain, or accept (single call site + server idempotency) with a comment. **Scope:** Small change.
- **CQ2 — X-CSRF-Token attached to query operations too.** `addAuthToOperation` attaches the header to *every* operation including queries, whereas task 05/06 say "keep query-only reads ungated." Correct, because `/graphql` is POST-only and the server gates by method — a contract nuance, not a bug (`auth.md:52` explains it). **Recommendation:** no code change; ensure "ungated reads" is understood as server-side method gating. **Scope:** none.
- **CQ3 — Hand-rolled CSRF 403 GraphQL envelope may not match urql/Yoga handling.** `sendGraphqlCsrfError` returns HTTP 403 with `{errors:[{message,extensions:{code}}]}`; GraphQL-over-HTTP is normally 200-with-errors, and the dashboard's auth-error path has no `CSRF_VALIDATION_FAILED` mapping. **Evidence:** `csrf.ts:47-57`; `urql-client.ts:17,60-61`. **Recommendation:** before the enforce flip, add dashboard handling (re-bootstrap + retry once) + a test asserting urql parses the 403 envelope. **Scope:** Small change.
- **CQ4 — `isCsrfExempt` returns true for all safe methods (naming overload).** Logic correct but the name conflates "safe method, no check applies" with "exempt path." **Recommendation:** one-line JSDoc clarifying the safe-method short-circuit. **Scope:** Small change.

## Test coverage findings

- **Existing (strong):** `csrf.test.ts` (exempt-path matcher, timing-safe compare edges, report-only debug-and-pass, enforce 403 for /graphql + REST, matching/mismatch via inject, narrow exemption surface); `auth.integration.test.ts` (GET /auth/csrf 204 + full cookie-attribute assertions, idempotent re-fetch, set on register/login, rotate on refresh, clear on logout, origin-check on refresh/logout); `build-app.integration.test.ts` (body-limit, CORS, origin reject); `stripe-webhook.integration.test.ts` (raw-body + exemption end-to-end); dashboard `csrf.test.ts` (parse/read/header/merge/attach/bootstrap).
- **Missing:** no test for `POST /email/unsubscribe` under the CSRF preHandler (origin-exempt but NOT csrf-exempt — SEC1; latent enforce regression); no dashboard test that a real operation through `createDashboardUrqlClient` attaches `X-CSRF-Token`; no end-to-end enforce-mode test through the real harness (deferred — DIFF4).
- **Weak:** `csrf.test.ts` hardcodes `id:'req-report-only'` for both modes (request_id assertion is cosmetic); `ensureCsrfBootstrap` tests don't cover concurrent-first-call dedupe (CQ1) or that the in-flight promise resets in `finally`.
- **Recommended:** integration test for `POST /email/unsubscribe` (succeeds report-only; documents/guards enforce requirement); before enforce flip — dashboard live-operation header-attach test + a harness test threading rs_csrf+x-csrf-token through `POST /graphql` under `CSRF_MODE='enforce'`; `ensureCsrfBootstrap` concurrency test.

## Dead code and duplication

- **Duplication (Low):** CSRF cookie/header names duplicated across packages (backend `CSRF_COOKIE_NAME`/`CSRF_HEADER_NAME='x-csrf-token'` vs frontend `'rs_csrf'`/`'X-CSRF-Token'`). Acceptable cross-package duplication (no shared transport-constants boundary; header casing differs intentionally — HTTP headers are case-insensitive and `mergeHeaders` normalizes). `cookies.ts:8`, `csrf.ts:5`, dashboard `csrf.ts:9-10`.
- **Duplication (Low):** `setCsrfCookie(reply, generateCsrfToken())` repeated at 4 auth-establishment sites (`login.ts:55`, `register.ts:130`, `refresh.ts:101`, `google-oauth-callback.ts:144`). Optional: a `rotateCsrfCookie(reply)` helper.

## Readability, comments, and JSDoc

- `csrf.ts:77-79` — the debug-vs-warn comment is valuable but doesn't cross-reference the spec audit note (which says warn); add a note that debug in report-only is intentional and the monitoring window must run at `LOG_LEVEL=debug` (mirror `operating-manual.md:323`).
- `csrf.ts:20` (`isCsrfExempt`) — add JSDoc: "Returns true when no CSRF check applies — safe method or explicitly-exempt path."
- `app.tsx:35-49` — add a brief comment tying the `csrfReady` gate to spec 0021 AC2 (ensures rs_csrf exists before the anonymous AppBootstrap POST).

## Security, permissions, and data consistency

- **SEC1 (csrf-session-token) — undocumented enforce-mode blocker.** `POST /email/unsubscribe` is exempt from the **origin** allow-list (`build-app.ts:62-66` when `origin === email.publicApiOrigin`) but is **NOT** in `EXEMPT_EXACT_PATHS` and carries no `rs_csrf` cookie (it's a same-origin HTML form from the public API origin). Today (report-only) this is harmless (debug log only), but on the enforce flip the global CSRF preHandler **would 403 every unsubscribe POST**, breaking the flow. This blocker is **not** in the spec closeout (which lists only the AppBootstrap POST and the harness). **Evidence:** `build-app.ts:62-66`; `csrf.ts:8-12`; `email/routes/unsubscribe.ts:34,72`. **Recommendation (owner decision 2026-06-17 — apply recommendation): option (a)** — add `/email/unsubscribe` to `EXEMPT_EXACT_PATHS`, trusting the signed unsubscribe token for intent (same model as the Stripe webhook), keeping the origin allow-list + token as defense-in-depth. Add a guarding integration test, and document it as a **third enforce-mode blocker** in the spec closeout. **Severity:** Low now, **Medium-High at enforce time.**
- **SEC2 (csrf-session-token) — core mechanism sound.** Token = 32 random bytes base64url (256-bit), compared with `timingSafeEqual` after a length guard, rejecting non-string/array header values; cookie non-HttpOnly by design with SameSite=Lax + Secure-in-prod + Path=/ + no Domain — matches the spec. No defects in entropy/double-submit/constant-time compare. `tokens.ts:77-78`; `csrf.ts:33-45`; `cookies.ts:37-44`.
- **SEC3 (external-access) — webhook integrity intact.** Stripe raw body preserved across the CSRF layer (preHandler reads only cookies/headers; `/webhooks/stripe` exempt from both origin + CSRF; signature verifies the buffer-parsed body) — verified end-to-end with a non-dashboard origin. Confirms the 0020 cross-spec dependency. `csrf.ts:70-100`; `webhook.ts:16-43`.

## Recommended action plan

1. **Must fix before production:** none for report-only. **Before the enforce-mode flip:** resolve **SEC1** (`POST /email/unsubscribe`) and **CQ3** (dashboard `CSRF_VALIDATION_FAILED` handling + re-bootstrap-and-retry), and thread the harness with cookie+header (DIFF4).
2. **Should fix soon:** update the spec closeout for the now-awaited bootstrap (DIFF1) and document the unsubscribe enforce blocker (SEC1); document the `LOG_LEVEL=debug` monitoring requirement (DIFF7).
3. **Nice to have:** CQ1 (bootstrap concurrency dedupe + test), CQ4 (`isCsrfExempt` JSDoc), `rotateCsrfCookie` helper, DIFF6 (reconcile logged fields with the spec).
4. **Spec/documentation updates:** spec:81-97 + task07 (bootstrap awaited — DIFF1); spec:73 telemetry (debug-level — DIFF7); spec:289-294 Activity Log fields (DIFF6); add `/email/unsubscribe` as a documented enforce blocker (SEC1); optional `EXEMPT_PATHS`→`EXEMPT_EXACT_PATHS` (DIFF2); reconcile `auth.md:22` "approved" vs `shipped-with-gaps` (DIFF5).

## Open questions for Gijs

All three resolved 2026-06-17 (owner: "apply recommendation"):

1. **Enforce-mode unsubscribe (SEC1): RESOLVED — option (a).** Make `POST /email/unsubscribe` CSRF-exempt (add to `EXEMPT_EXACT_PATHS`), trusting the signed unsubscribe token like the Stripe webhook; keep origin + token as defense-in-depth. Add a guarding test and document it as a third enforce blocker.
2. **Monitoring gate (DIFF7): RESOLVED — promote to an info-level metric.** Emit a dedicated info-level counter/metric for report-only CSRF failures so the monitoring gate does not depend on running production at `LOG_LEVEL=debug`. (Keep the debug log line too.)
3. **Log field contract (DIFF6): RESOLVED — keep the privacy-conscious field set; update the spec to match.** Do not add raw `request_ip`/`user_id` at the preHandler (user is unknown there; raw IP avoided deliberately). The `enforced` boolean already conveys `csrf_mode`; add an explicit `csrf_mode` field only if the info-level metric (Q2) needs it. Update spec §289-294 to the actual fields.
