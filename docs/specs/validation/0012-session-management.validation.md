# Validation: 0012 - Session Management

Source spec: `./docs/specs/0012-session-management.md`
Task dir: `./docs/tasks/0012-session-management/` (8 tasks)

## Status

- Implementation status: **Complete**
- Confidence: **High**
- Risk level: **Low**

Verification evidence (2026-06-17): `pnpm typecheck`/`lint` PASS; unit tests PASS (incl. dashboard `parse-user-agent`, `format-session-row`, `session-error-map`, and api `sessions.mapper`/`session-revocation.logging`); `apps/api` integration PASS incl. `my-active-sessions`, `revoke-session`, `revoke-all-other-sessions`, `helpers/sessions` (3 files / 11 tests in the targeted probe); `packages/database` integration PASS incl. `auth-sessions.repo`.

A clean, well-tested feature. Authorization, cross-user isolation, atomic revocation, and refresh-token hashing/rotation all meet the non-negotiables, and revocation takes effect immediately on the GraphQL path (closing the "access token valid until expiry" gap). The only substantive item is a **no-op "Sign out of other devices" toggle** carried over from the password-change form (a 0011-owned surface). Remaining differences are documentation drift (paths, i18n key names, NOT_FOUND vs FORBIDDEN in old task prose).

## Scope reviewed

- Schema/repo: `packages/database/src/schema/auth-sessions.ts`; `repositories/auth-sessions.repo.ts`
- API: `apps/api/src/modules/auth/helpers/{sessions,tokens,cookies,logout}.ts`; `queries/{my-active-sessions,sessions.mapper}.ts`; `mutations/{revoke-session,revoke-all-other-sessions}.ts`; `routes/refresh.ts`; `core/graphql/context.ts`
- Dashboard: `apps/dashboard/src/modules/account/{components/{sessions-tab,session-row,sign-out-others-confirm-dialog}.tsx, lib/{parse-user-agent,format-session-row,session-error-map}.ts, api/{use-my-active-sessions,use-revoke-session,use-revoke-all-other-sessions,session-mutation-refetch}.ts}`
- i18n: `packages/i18n/src/locales/en/account.ts`
- Tests: `my-active-sessions`/`revoke-session`/`revoke-all-other-sessions`/`helpers/sessions`/`session-revocation.logging`/`sessions.mapper` (api); `auth-sessions.repo` (db); dashboard `parse-user-agent`/`format-session-row`/`session-error-map`/`session-mutation-refetch`

## Spec/task implementation matrix

| Spec item / task | Status | Evidence | Notes |
|---|---|---|---|
| Task 01: GraphQL SDL (AuthSessionInfo, payloads, query+mutations) | Implemented | `schema/auth.schema.graphql:37-61,92-103` | Per newer spec body (city/country; `RevokeSessionPayload{success,signedOutCurrent}`), not older task-01 SDL. |
| Task 02: repo helpers + parseUserAgent | Implemented | `auth-sessions.repo.ts:42-58,124-142`; dashboard `parse-user-agent.ts` | UA parsing is dashboard-side (ua-parser-js) per spec Decisions, not an api helper. |
| Task 03: resolvers + mapper | Implemented | `queries/my-active-sessions.ts`; `mutations/revoke-*.ts`; `queries/sessions.mapper.ts` | `revokeSession` = single atomic conditional UPDATE; cross-user → NOT_FOUND (newer spec). See DIFF3. |
| Task 04: dashboard gql.tada docs + hooks | Implemented | `graphql/{queries,mutations}/...`; `api/use-*` | Both mutations re-execute query `network-only` via shared `refetchMyActiveSessions`. |
| Task 05: Active sessions card | Implemented | `components/sessions-tab.tsx`, `session-row.tsx` | Per-row UI, Current pill, Revoke, footer sign-out-all + neutral confirm dialog. |
| Task 06: i18n + a11y | Implemented | `account.ts:127-165`; `session-row.tsx:84-90` | `role=list`, aria labels present. Key names diverge from spec table (DIFF2). |
| Task 07: backend integration tests | Implemented | the four integration files | Comprehensive. Gap: city/country not exercised via GraphQL/integration path. |
| Task 08: dashboard pure-helper tests | Implemented | `parse-user-agent.test.ts`, `format-session-row.test.ts`, `session-error-map.test.ts` | Covered. |
| AC1: myActiveSessions newest-first, cap 25, isCurrent, no hash/revokedAt/userId/updatedAt leak | Implemented | repo `orderBy desc(createdAt),desc(id) limit 25`; mapper explicit literal; test:142-144 | Satisfied. |
| AC2: revokeSession atomic, `{success,signedOutCurrent}`, clears both cookies on current revoke | Implemented | `revoke-session.ts:27-57`; test:199-223 | Revoked row not echoed. |
| AC3: revokeAllOtherSessions revokes non-current, returns count | Implemented | `revoke-all-other-sessions.ts:12-16`; repo:124-142 | count=2 + current preserved (test). |
| AC4: cross-user isolation; missing/foreign/expired/already-revoked all NOT_FOUND | Implemented | `revokeByIdForUser WHERE id+userId+isNull(revokedAt)+gt(expiresAt,now)`; 4 tests | No enumeration oracle. |
| AC5: Sessions tab per-row UI; current row no inline button | Implemented | `session-row.tsx:46-94`; `sessions-tab.tsx:119-191` | `canRevokeSessionRow` hides Revoke for current row. |
| AC6: full IP + city/country prefix when present | Implemented | mapper:10-13; `format-session-row.ts:81-89` | Functionally complete; not exercised via full GraphQL integration path (test gap). |
| AC7: no new permission keys | Implemented | resolvers use `requireAuth`+`ctx.user.id` only | Per-user implicit scope. |
| AC8: no activity rows; bounded structured logs; never sessionId/UA/IP | Implemented | `revoke-*.ts`; `session-revocation.logging.test.ts` | Exact key sets asserted. |
| AC9: copy under `account.sessions.*`; `signOutOfThisDevice.*` NOT introduced | Implemented | `account.ts:127-165`; grep confirms absence | Key naming diverges (DIFF2) but forbidden keys absent. |
| AC10: `changePassword` calls revoke-all-others unconditionally (flag does not gate) | Implemented | `change-password.ts:68-72`; `signOutOtherSessions` parsed but never read | Flag still in contract+UI but ignored (CQ1). |
| AC11: issueSession captures UA/IP/city/country; refresh preserves all four | Implemented | `sessions.ts:13-30` (cf-ip headers); `rotateRefreshByHash` updates hash/expiry only; refresh test preserves UA/IP | city/country capture NOT integration-tested (test gap). |
| AC12: unauthenticated → UNAUTHENTICATED | Implemented | `requireAuth` in all three resolvers; tests | Satisfied. |
| AC13: non-UUID → INVALID_INPUT path `['sessionId']` | Implemented | `revoke-session.ts:13-25`; test | Satisfied. |
| AC14: rate-limit decision recorded | Implemented | `core/http/rate-limit.ts:13-43` | Session mutations added to existing auth-mutation bucket. |
| AC15 (mislabelled): mapper explicit literal, spread forbidden | Implemented | `sessions.mapper.ts:5-17`; `sessions.mapper.test.ts:25-34` | Prevents hash/userId/revokedAt leakage by construction. |

## Implementation vs spec differences

All differences are **non-defects** (doc drift / newer-spec wins).

- **DIFF1 — Stale paths.** Spec/tasks reference `apps/api/src/db/...`, a dedicated `0002_breezy_wolfsbane.sql` city/country migration, and `auth/sessions/mapper.ts`. Code: `packages/database/src/{schema,repositories}/auth-sessions.*`, city/country in the consolidated baseline `0000_breezy_siren.sql`, mapper at `queries/sessions.mapper.ts`. **Spec outdated — doc fix.**
- **DIFF2 — i18n key names.** Spec table names `account.sessions.title/helper/activeCount` (single ICU plural). Code uses `account.tabs.sessions.label/subtitle` for the header and split `activeCountOne/Other` (manual `formatActiveSessionCount`), plus `signedInPrefix/expiresPrefix/revoking/loading/empty.*/success.revoked`. **Spec outdated** — all copy localized, forbidden keys absent (AC9 holds).
- **DIFF3 — Cross-user → NOT_FOUND, single atomic UPDATE.** Old task-03 prose said FORBIDDEN + lookup-then-update-in-transaction. Code matches the **newer** spec body (NOT_FOUND, no enumeration oracle, atomic UPDATE). **Update task 03 prose.**
- **DIFF4 — Richer row subtext.** Spec said `{ip ?? unknownLocation} · {relative time}`; code composes `[location, activity, IP]` segments. **Spec outdated** (behavior is a superset).

## Code quality findings

### Critical / High / Medium
None.

### Low

- **CQ1 — "Sign out of other devices" toggle is a no-op control.** `changePassword` unconditionally revokes all other sessions and ignores `input.signOutOtherSessions`, yet the dashboard renders a checkbox (default true) bound to that flag and the success toast always says "Other devices were signed out." Unchecking does nothing. This is the intentional 0012 decision (AC10), but the UI presents a meaningful-looking choice that isn't. **Evidence:** `change-password.ts:68-72`; `validation/auth.ts:93`; `password-tab.tsx:49,101-117`; `password-change-form.ts:22-27,64-75`. **Recommendation (owner decision 2026-06-17 — apply recommendation): remove** the `signOutOtherSessions` field from `ChangePasswordInput` SDL, `validation/auth.ts`, `password-change-form.ts`, and `password-tab.tsx`, and keep the always-revoke behavior (AC10). Removing it (rather than honoring it) preserves the security-positive default — a password change always invalidates other sessions — instead of giving users a way to leave compromised sessions alive. This is a **0011-owned** surface; coordinate the change there. **Scope:** Small change.
- **CQ2 — Logout uses `verifyAccessTokenIgnoringExpiry` with `clockTolerance:'365d'`.** Lets a user revoke their server-side session after the 600s access token expired. Signature + `'access'` audience are still verified (no forgery), and it's documented + scoped to logout — but a 1-year tolerance is broad. **Evidence:** `logout.ts:18-27`; `tokens.ts:55-72`. **Recommendation:** acceptable as-is; if tightening, a tolerance equal to the refresh-token TTL suffices. *Verified: confirmed; bounded, not a defect.* **Scope:** Small change.

## Test coverage findings

- **Existing (strong):** caller-only filtering / isCurrent / cap-25 / no-leak (`my-active-sessions`); non-current + NOT_FOUND variants + current-revoke-clears-cookies (`revoke-session`); revokes-others-preserves-current + foreign-user-untouched (`revoke-all-other-sessions`); UA/IP capture + preserved-across-refresh (`helpers/sessions`); exact log key sets + no sensitive fields (`session-revocation.logging`); exact public key set (`sessions.mapper`); repo ownership/expiry/already-revoked + cross-user (`auth-sessions.repo`); dashboard UA/format/error-map.
- **Missing:** backend integration that **city/country are captured** from `cf-ipcity`/`cf-ipcountry` at session creation (AC11) — only dashboard format/mapper unit-tests touch them; `myActiveSessions` returning city/country **through the resolver** (the integration query selects only id/UA/IP/isCurrent/dates); end-to-end that `revokeAllOtherSessions` on the current session leaves it usable (a follow-up `me` succeeds) — current-preserved is asserted only at the DB row level.
- **Weak:** `sessions.integration.test.ts` asserts `ipAddress` is "any String" rather than a concrete client IP; leak assertions use `JSON.stringify().not.toContain(...)` (robust for current shape; the mapper key-set test is the stronger guard).
- **Edge cases:** `cf-ip*` as `string[]` / empty-string header → `readHeader` should coerce to null (untested in backend); refresh rotation preserving city/country (refresh test asserts UA/IP only).
- **Recommended:** add the cf-ip capture integration test (incl. array/empty → null); extend `my-active-sessions` to select+assert city/country; extend the refresh-preservation test to city/country.

## Dead code and duplication

- **Unused (Low):** `ChangePasswordInput.signOutOtherSessions` is plumbed through SDL, validation, form, and hook but never read by the resolver — effectively dead input (CQ1; 0011-owned).
- **Duplication (Low):** `revoke-*`/`my-active-sessions` integration files each redefine near-identical `cookieHeader`/`registerUser`/`loginUser` helpers. Optional: hoist into a shared `@test/helpers` module.

## Readability, comments, and JSDoc

- `components/sessions-tab.tsx:104-107` — the card header reuses `account.tabs.sessions.label/subtitle` (nav label) rather than a dedicated `account.sessions.title`; works but couples the heading to the nav label. Either add `account.sessions.title` or document the reuse. Cosmetic.
- `mutations/revoke-all-other-sessions.ts:17-26` — the try/catch logs `reason:'repository_error'` and rethrows; it's the only failure reason emitted, existing mainly to satisfy the logging contract. Fine as-is.

## Security, permissions, and data consistency

- **SEC1 (authorization) — correct (closes a known gap).** Revocation takes effect **immediately** on the GraphQL path: `context.ts:66-72` loads the session row by id every request and rejects on `revokedAt!==null`/expired, rather than trusting the still-valid JWT (confirmed by `revoke-session.integration.test.ts:217-222`). The access cookie is also shrunk ~10s vs JWT exp. The only residual window is `/auth/refresh`, which re-checks the row via `rotateRefreshByHash`'s `revokedAt`/expiry WHERE clause. No action.
- **SEC2 (workspace-isolation) — correct.** Cross-user isolation enforced at the repo layer: `revokeByIdForUser`/`revokeAllForUserExceptSession` scope the UPDATE by `user_id`; reads scope to `ctx.user.id`; foreign ids → NOT_FOUND. No action (session mgmt is per-user, not workspace-scoped; AC7).
- **SEC3 (token) — correct.** Refresh tokens stored only as HMAC-SHA256 (base64url), rotated every refresh, never persisted raw, never returned by `AuthSessionInfo`, never logged; the mapper's explicit literal structurally prevents `refreshTokenHash` leakage. No action.

## Recommended action plan

1. **Must fix before production:** none.
2. **Should fix soon:** CQ1 (owner decision 2026-06-17) — **remove** the no-op "Sign out of other devices" toggle: drop `signOutOtherSessions` from `ChangePasswordInput` SDL, `validation/auth.ts`, `password-change-form.ts`, and `password-tab.tsx`; keep always-revoke (AC10). Coordinate with 0011 ownership.
3. **Nice to have:** add backend integration coverage for `cf-ipcity`/`cf-ipcountry` capture (incl. array/empty → null) and city/country round-trip through `myActiveSessions`; extend refresh-preservation to city/country; hoist duplicated test helpers; CQ2 tolerance tightening (optional).
4. **Spec/documentation updates:** DIFF1 (paths + consolidated migration), DIFF2 (shipped i18n key set), DIFF3 (task-03 prose → NOT_FOUND + atomic UPDATE), DIFF4 (richer subtext).

## Open questions for Gijs

1. **"Sign out of other devices" checkbox (CQ1): RESOLVED 2026-06-17 — remove the toggle.** Keep the backend's always-revoke behavior (AC10); drop the misleading field from SDL/validation/form/UI. *(0011-owned surface; tracked here because 0012's session-revocation is what it claims to control.)* No open questions remain for 0012.
