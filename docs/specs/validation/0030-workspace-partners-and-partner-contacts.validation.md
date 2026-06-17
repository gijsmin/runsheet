# Validation: 0030 - Workspace Partners and Partner Contacts

Source spec: `./docs/specs/0030-workspace-partners-and-partner-contacts.md` (declared status: draft)
Task dir: `./docs/tasks/0030-workspace-partners-and-partner-contacts/` (17 tasks)

## Status

- Implementation status: **Complete**
- Confidence: **High**
- Risk level: **Low**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `partners-permissions.integration.test.ts` (+ partner-contacts repo tests).

Cleanly implemented and well-tested: partner + contact CRUD with archive/restore, the **single-primary-contact invariant** (transactional clear-then-set + partial unique backstop, idempotent), workspace isolation, partner activity feed, and `partner.*` workspace-scoped permission keys correctly **excluded** from the event-eligible set. Findings are Low (a confirmation-dialog inconsistency + website validation message). The only substantive item is a **product decision** on the seeded partner-role matrix.

## Scope reviewed

`packages/database/src/schema/{partners,partner-contacts}.ts` + `repositories/{partners.repo,partner-contacts.repo}.ts` (clearPrimaryForPartner) + `activity-log/target-feed.ts`; `apps/api/src/modules/partners/**` (partner CRUD + archive/restore, contact CRUD + set-primary + archive/restore, `assertPartnerEditable`, helpers/access, fields, activity, queries/partner-activity); `partner.schema.graphql`; `packages/validation/src/partners/{primitives,schemas,contacts}.ts`; `core/permissions` (partner category); dashboard `modules/partners/**` (list/detail/contacts, parse-partner-route, partner-form); `i18n`; tests above.

## Spec/task implementation matrix

13 Implemented, 1 Different (seeded role matrix). Highlights:

| Item | Status | Evidence |
|---|---|---|
| partners + partner_contacts tables (type enum 10, status active/archived/deleted; is_primary partial unique) | Implemented | `schema/{partners,partner-contacts}.ts` |
| Partner CRUD + archive/restore; `assertPartnerEditable` blocks writes on archived | Implemented | `modules/partners/mutations/*` |
| Contact CRUD + set-primary + archive/restore | Implemented | `contacts/mutations/*` |
| Single-primary invariant (transactional clear + partial unique; archive clears is_primary) | Implemented | `set-primary/create/update-partner-contact.ts`; `partner_contacts_one_primary`; test `:254-281` |
| Workspace isolation (repo filters/derives workspaceId; activity feed scoped) | Implemented | `partners.repo.ts:107-133`; `target-feed.ts`; test `:241-277` cross-ws → NOT_FOUND |
| `partner.*` keys NOT event-eligible | Implemented | partners catalog category; negative test |
| `partnerActivity` query (gated partner.view + partner.activity.view) | Implemented | `queries/partner-activity.ts:24-29` |
| Activity metadata: bounded {from,to}; free-text {changed:true} | Implemented | `activity.ts:44-127`; test `:388-420` |
| Seeded workspace-role partner-key assignment | Different | broader than Task-01 "Owner+Admin only" default (DIFF-1) |

## Implementation vs spec differences

- **DIFF-1 (*needs product decision*) — Seeded partner-role matrix is broader than Task-01's recommended default.** `roles.constants.ts:99-103` seeds Event Creator a write subset (partner.view/create/update + contacts.view/create/update/restore + activity.view) and Guestlist Manager/Check-in Staff/Viewer the read-only pair — vs Task-01's conservative "Owner+Admin only". Documented as an explicit 2026-05-30 maintainer decision matching the spec *body*'s original matrix, and locked by a test. **Not a defect** — a role-matrix product call. Confirm and reconcile Task-01 + `docs/domains/partners.md`.
- **DIFF-2 — Domain-doc sync** (`partner.contacts.restore` + `partnerActivity` in `docs/domains/partners.md`) is a documentation follow-up; code is correct, doc not verified here.

## Code quality findings

### Critical / High / Medium — none.

### Low
- **CQ-1 (readability) — List-row archive/restore uses `globalThis.confirm`** while the detail Danger Zone uses the design-system `ConfirmDialog` — inconsistent, non-themeable, non-i18n-native confirmation for the same destructive action. `partners-list-page.tsx:124,135` vs `partner-details-tab.tsx:228-251`. **Rec:** route the list actions through the shared `ConfirmDialog`. Small change.
- **CQ-2 (error-handling) — `partnerWebsiteSchema` pipes a host-prefixed string through `z.url()` with a generic error** (`primitives.ts:38-44`); an invalid fragment yields a generic invalid-input rather than a field-specific website message. **Rec:** attach a dedicated website error message. Small change.

## Test coverage findings

- **Existing (strong):** `partners-permissions.integration.test.ts` (per-key authz, cross-workspace NOT_FOUND, activity metadata redaction, free-text {changed:true}); partner-contacts repo tests (partial-unique rejects 2nd primary).
- **Missing:** explicit `partnerActivity` pagination/cursor test (relies on shared ActivityConnection helper tests); demo-seeder single-primary validity (low risk — runs through repos with the partial index).

## Dead code and duplication

- **Duplication:** partner GraphQL operation strings redeclared across 3 integration test files. **No genuine dead code** (`partners.repo.setStatus`/`partnerContacts.repo.setStatus` look unused by the module — mutations use `transitionStatus` — but the demo seeder uses them, so they're live).

## Readability, comments, and JSDoc

- `partners-list-page.tsx:124,135` — replace `globalThis.confirm` with `ConfirmDialog` (CQ-1).

## Security, permissions, and data consistency

All **Low / positive**:
- **SEC-1 (authorization):** every resolver `requireWorkspacePermission` with the specific key, workspace derived from the loaded partner (never client input / contact's denormalized workspace_id).
- **SEC-2 (workspace-isolation):** enforced at repo + activity feed; cross-workspace contact write → NOT_FOUND (tested).
- **SEC-3 (data-consistency):** single-primary invariant via transactional clear-then-set + partial unique; archive of primary clears is_primary (restore stays conflict-free).
- **SEC-4 (validation):** strict Zod (`.strict()` rejects unknown keys); patch updates require ≥1 field; SDL inputs expose no order/portal/token fields (0032/0033 surface can't leak into 0030).
- **SEC-5 (validation):** activity metadata never carries raw free-text/PII (name/email/phone/notes/role/website as {changed:true}; bounded {from,to} for type/status/is_primary); denylist runs.

## Recommended action plan

1. **Must fix before production:** none.
2. **Should fix soon:** **confirm DIFF-1** (seeded partner-role matrix) with product and reconcile Task-01 + `docs/domains/partners.md` (code is a documented, tested maintainer decision — settle the canonical matrix rather than change code).
3. **Nice to have:** CQ-1 (unify confirmation dialog), CQ-2 (website error message); add a `partnerActivity` pagination test.
4. **Spec/documentation updates:** record the final approved seeded-role matrix in Task-01 (DIFF-1); sync `docs/domains/partners.md` with `partner.contacts.restore` + `partnerActivity` (DIFF-2); promote the spec from draft once DIFF-1 is ratified.

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **DIFF-1:** Should non-Owner/Admin workspace roles (Event Creator write subset; Guestlist Manager/Check-in Staff/Viewer read-only) receive partner permissions as currently seeded, or be restricted to Owner+Admin per Task-01's default? (Code chose the broader matrix with a documented override; needs ratification.)
2. **Single-primary rule:** the spec asks whether a partner with contacts must *always* have a primary. The implementation allows **zero** primaries after archiving/demoting (at most one; restore doesn't auto-restore). Confirm this is the intended rule.
3. Was `docs/domains/partners.md` synced to add `partner.contacts.restore` + `partnerActivity` (not verifiable from code)?
