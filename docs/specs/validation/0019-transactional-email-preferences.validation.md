# Validation: 0019 - Transactional Email Preferences

Source spec: `./docs/specs/0019-transactional-email-preferences.md`
Task dir: `./docs/tasks/0019-transactional-email-preferences/` (01–15)

## Status

- Implementation status: **Complete**
- Confidence: **High**
- Risk level: **Low**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `email/preferences/resolvers.integration.test.ts`, `email-preferences.repo.integration.test.ts`, `enqueue.test.ts`, unsubscribe token/apply/route tests, `render.test.ts`. Backend (catalog, parser, enqueue enforcement, signed unsubscribe token, user-scoping) is correct and well-tested. The one real defect is **dashboard-side**: the Notifications tab maps only 8 of 16 catalog families to copy keys, so billing/email-change rows render the **raw `system.*` string** (CQ-1, confirmed Medium). Plus dead catalog/repo surface.

## Scope reviewed

`email/preferences/{catalog,email-type,mapper}.ts` (+tests), `queries/my-email-preferences.ts`, `mutations/update-email-preferences.ts`, `outbox/{enqueue,outbox.types}.ts`, `unsubscribe/{token,apply}.ts`, `routes/{unsubscribe,internal-email-routes}.ts`, `config.ts`; `email.schema.graphql`; `schema/email-preferences.ts` + repo (+ integration test); `packages/email/{registry,template-key,render}.ts` + Footer; dashboard `notifications-tab.tsx`, `lib/email-preferences-state.ts` (+test), `api/*`, graphql docs; `i18n/account.ts`; callers (deactivate/invite/billing/security-email); tests above.

## Spec/task implementation matrix

All tasks 01–15 + AC rows **Implemented**, except task 11 (Notifications UI) **Partial** (CQ-1). Highlights:

| Item | Status | Evidence | Notes |
|---|---|---|---|
| Task 01: `email_preferences` table (PK user_id+email_type, FK cascade, default enabled) | Implemented | `schema/email-preferences.ts:11-29`; migration :229-235,612 | packages/database; squashed migration (DIFF-2) |
| Task 02: stable email-type parser (strips final `.vN`, keeps dotted segments) | Implemented | `email-type.ts:1-13` + test | regex-based |
| Task 02: server-authoritative catalog + completeness test | Implemented | `catalog.ts:16-191`; `catalog.test.ts:25-38` | 16 families (grown registry — DIFF-1) |
| Task 03: repo read/upsert scoped by user_id; missing row defaults enabled; mandatory in model | Implemented | `email-preferences.repo.ts:22-137`; `mapper.ts:6-19` | 2 unused repo methods (DC-1) |
| Task 04: GraphQL type/enum/inputs + query + mutation (auth, max-50/dup/unknown/mandatory) | Implemented | `email.schema.graphql:1-30`; `update-email-preferences.ts:13-63` | max-50 branch untested |
| Task 05: central enqueue enforcement (mandatory bypass; configurable needs recipientUserId; disabled→skipped) | Implemented | `outbox/enqueue.ts:25-78`; `enqueue.test.ts` | all callers updated |
| Task 06: signed unsubscribe token (HMAC of exact payload part, timing-safe, generic reject, idempotent) | Implemented | `unsubscribe/token.ts:12-73`; `apply.ts:10-33`; `routes/unsubscribe.ts` | GET no mutation; POST idempotent |
| Task 08: footer manage-prefs URL + unsubscribe only for configurable+recipientUserId | Implemented | `enqueue.ts:80-117`; `Footer.tsx:54-64`; `render.test.ts:155-196` | invitations omit recipientUserId → no unsubscribe |
| Task 11: Notifications tab (skeleton/error/grouped/mandatory-pinned/optimistic/rollback/reconcile) | **Partial** | `notifications-tab.tsx:76-249` | `TYPE_COPY_KEYS` covers 8/16 → billing/email_change raw strings (CQ-1) |
| Task 12: remove inert topbar bell | Implemented | bell removed from `dashboard-topbar.tsx` | |
| Mandatory always sent + enabled; per-user scoping; default enabled | Implemented | `mapper.ts:15-18`; `enqueue.ts:33`; repo `?? true` | tested |

## Implementation vs spec differences

All **spec-outdated** (code authoritative):
- **DIFF-1 — Catalog includes `email_change_requested/confirmed` + google + billing families as active** (spec listed some as FUTURE-only). The registry/catalog completeness test makes code authoritative. *Update spec Email Catalog* to promote them.
- **DIFF-2 — Schema/repo in packages/database; table in squashed `0000_breezy_siren.sql`** (not `apps/api/src/db` / `0007_classy_goblin_queen.sql`). *Spec/audit paths outdated.*
- **DIFF-3 — Catalog `labelKey`/`descriptionKey`/`sourceTemplateKeys` populated but never read server-side** (GraphQL exposes only emailType/category/mandatory/enabled; the dashboard maintains its own `TYPE_COPY_KEYS`). *Both acceptable but a drift hazard* — surface them via GraphQL (fixes CQ-1) or delete them.

## Code quality findings

### Critical / High — none.

### Medium
- **CQ-1 (bug, *verified*) — Dashboard `TYPE_COPY_KEYS` is out of sync with the server catalog → billing/email-change rows render raw email-type strings.** `TYPE_COPY_KEYS` covers 8 of 16 families (workspace ×3, security ×5 incl. google ×2); the 6 billing families + `email_change_requested/confirmed` fall through to `UNKNOWN_TYPE_COPY_KEYS` whose label is the literal `'{emailType}'`. Billing entries are configurable (live toggles); email_change are mandatory (pinned) — both render in the tab, so users see `'system.billing.subscription_started'` as the row label despite correct localized copy existing in `account.ts:263-292`. **Evidence:** `notifications-tab.tsx:20-61,70-73,190-191`; `catalog.ts` returns all 16. **Impact:** visible UX regression / contract drift on live billing toggles. **Rec:** drive labels off the catalog (add the missing entries, or expose `labelKey`/`descriptionKey` via GraphQL and translate those — removes the duplicate source of truth, DIFF-3); add an assertion tying `TYPE_COPY_KEYS` to the catalog. Small change. *(Hinges on a product decision — see Open Q.)*

### Low
- **CQ-2 (readability) — `updateEmailPreferences` validates mandatory before duplicate**, so duplicate mandatory inputs report "Mandatory" not "Duplicate" (both INVALID_INPUT). `update-email-preferences.ts:43-61`. **Rec:** leave as-is, or move the duplicate check first. No action required.
- **CQ-3 (error-handling) — `upsertMany` doesn't de-dup `emailType` within a batch**; Postgres rejects ON CONFLICT with duplicate target rows. The resolver already rejects duplicates, but a future caller passing duplicates gets an opaque DB error. `email-preferences.repo.ts:77-100`. **Rec:** dedupe in `upsertMany` (last-write-wins) or document the precondition. Small change.

## Test coverage findings

- **Existing (strong):** `email-type.test.ts`, `catalog.test.ts` (registry↔catalog completeness), `enqueue.test.ts` (configurable-without-recipient throws; disabled skipped; mandatory bypass; billing skip), unsubscribe `token`/`apply`/route tests, `resolvers.integration.test.ts` (unauth/defaults/dup/unknown/mandatory/upsert/stray-mandatory), repo integration test, `render.test.ts` (footer parity), dashboard `email-preferences-state.test.ts`.
- **Missing:** assertion that billing/email_change rows render with correct localized copy (would have caught CQ-1 — a pure `emailType→copy-key` helper extracted from the tab could be unit-tested + tied to the catalog); negative test that the unsubscribe page never echoes a decoded user id / logs the raw token.
- **Weak/edge:** max-50 mutation rejection (`:36-40`) untested; same-length signature bit-flip / cross-secret token rejection untested; multi-type configurable upsert untested.
- **Recommended:** post-51-entries → INVALID_INPUT; cross-secret + length-flip token rejection; a copy-key-mapping helper test guarding every catalog category/type has a non-fallback label; multi-entry upsert returns the full refreshed catalog.

## Dead code and duplication

- **Dead:** `listForUserAndTypes` repo method (zero references — `email-preferences.repo.ts:122-136`); `findByUserAndType` used only by its own test.
- **Unused:** catalog `labelKey`/`descriptionKey`/`sourceTemplateKeys` (DIFF-3) — surface via GraphQL or delete.
- **Duplication:** type→copy-key copy lives twice (unused server `labelKey` vs used dashboard `TYPE_COPY_KEYS`); category order restated in 3 places (GraphQL enum, dashboard `EMAIL_PREFERENCE_CATEGORY_ORDER`, server catalog union). Consolidate per CQ-1.

## Readability, comments, and JSDoc

- `enqueue.ts:28-32` — comment that only `system.*` families are catalogued and `event.*`/future namespaces intentionally bypass preference enforcement.
- `routes/unsubscribe.ts:63-93` — note the GET page intentionally renders the opaque unverified token into the form (generic, no disclosure).

## Security, permissions, and data consistency

All **Low / positive**:
- **SEC-1 (authorization):** user-scoped, no workspace permission; both resolvers require auth; repo `where eq(userId)`.
- **SEC-2 (csrf-session-token):** unsubscribe token signs the exact base64url payload part with HMAC-SHA256, timing-safe verify (length pre-check on the public-length signature); malformed/unknown/mandatory/missing-user all generic; raw token never logged.
- **SEC-3 (validation):** unsubscribe POST idempotent, only sets `enabled=false` for one configurable type of the payload user; mandatory types can't be unsubscribed.
- **SEC-4 (data-consistency):** shared `TOKEN_SECRET` signs both auth + unsubscribe tokens but payload structures differ → no token-confusion; unsubscribe limited to one non-privileged effect. (Optionally derive a domain-separated subkey later.)
- **SEC-5 (data-consistency):** rendered bodies with an unsubscribe URL are encrypted at rest in the outbox.

## Recommended action plan

1. **Must fix before production:** none.
2. **Should fix soon:** **CQ-1** — wire billing + email_change copy into the Notifications tab (prefer driving labels off the catalog/GraphQL to prevent recurrence, DIFF-3). *(Depends on the Open Q product decision.)*
3. **Nice to have:** remove dead `listForUserAndTypes` (+ decide `findByUserAndType`); remove unused catalog fields or expose via GraphQL; add max-50 + cross-secret/length-flip token tests + a copy-key-mapping helper test; CQ-3 (dedupe in `upsertMany`); readability comments.
4. **Spec/documentation updates:** DIFF-1 (promote email_change/google/billing into the active catalog), DIFF-2 (packages/database + squashed migration paths).

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


_Owner delegated these to the validator (2026-06-17); decided as follows:_

1. **Billing prefs user-facing now? → YES (so CQ-1 is a should-fix).** Billing emails (0020) are shipped, the catalog-completeness test treats all 16 families as live, and the Notifications tab already renders billing/email-change rows — so the right resolution is to **wire their copy** (CQ-1), not to hide them (hiding would contradict the completeness test and leave shipped, user-affecting emails unmanageable). Drive labels off the catalog/GraphQL to prevent recurrence (DIFF-3).
2. **Reusing `TOKEN_SECRET` for unsubscribe → acceptable for MVP.** The payload structure differs from auth action-tokens (no confusion risk) and the effect is a single non-privileged preference toggle. Optionally derive a domain-separated subkey (`HMAC(secret,'unsubscribe')`) later; not blocking.
3. **Visible user id in the unsubscribe URL → acceptable for MVP** per the spec, since the token is HMAC-signed (tampering rejected) and only toggles a non-mandatory preference. Schedule the opaque-token-table fallback only if privacy standards tighten; not blocking.

No open questions remain for 0019.
