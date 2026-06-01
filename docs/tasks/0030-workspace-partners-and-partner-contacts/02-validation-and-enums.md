# 02. Partner enums and validation schemas

Status: **not started**

## Spec Section

[0030 §Data Model Changes](../../specs/0030-workspace-partners-and-partner-contacts.md) (enums),
§Validation Rules.

## Goal

Add the three partner enums and the four Zod input schemas (with normalization helpers) that the
schema, repositories, and resolvers depend on. Enums and validation come first so everything
downstream can reference fixed value sets.

## Dependencies

- 01 (type-picker-all-10 and validation decisions confirmed).

## Scope

- **Enums** — new `packages/database/src/enums/partners.ts` following the `pgEnum` + `*Values as
  const` pattern in `enums/guestlists.ts`:
  - `partner_type` — **all 10** values: `artist`, `agency`, `crew_company`, `supplier`, `sponsor`,
    `press`, `security`, `hospitality`, `volunteer_organization`, `other`.
  - `partner_status` — `active`, `archived`.
  - `partner_contact_status` — `active`, `archived`.
  - Re-export from `packages/database/src/enums/index.ts` (type + values array).
- **Validation** — new `packages/validation/src/partners.ts` re-exported from
  `packages/validation/src/index.ts`, mirroring `packages/validation/src/guestlists.ts`/`items.ts`:
  - `createPartnerInputSchema` — `name` (required, trimmed, 1–120 chars), `type` (enum refinement →
    one of the 10), `website`/`emailDomain`/`phone` (optional, trimmed, normalized; empty/whitespace
    → null), `notes` (optional, trimmed, ≤ 2000 chars, empty → null).
  - `updatePartnerInputSchema` — **patch-style**: all fields optional; omitted = unchanged; nullable
    fields cleared with explicit `null`; refine "≥ 1 field present".
  - `createPartnerContactInputSchema` — `firstName` (required, trimmed, 1–80), `lastName`/`role`/
    `email`/`phone`/`notes` (optional, trimmed, empty → null), `email` validated as email when
    present, `isPrimary` (optional bool).
  - `updatePartnerContactInputSchema` — patch-style equivalent.
  - **Normalization helpers** (exported, unit-tested): `normalizePartnerWebsite` (trim; normalize to
    a URL; null on empty), `normalizePartnerEmailDomain` (trim, lowercase, strip a leading `@`; null
    on empty), `normalizePartnerPhone` (trim; null on empty). Reuse existing validation utilities
    where present rather than re-implementing.
  - Export inferred types `CreatePartnerInput`, `UpdatePartnerInput`, `CreatePartnerContactInput`,
    `UpdatePartnerContactInput`.

## Non-scope

- DB tables / migration (Task 03), permission keys (Task 04 — they live in the permission catalog,
  **not** `OPERATIONAL_EVENT_PERMISSION_KEYS`), SDL (Task 05).
- Contact-search input, order/portal/token fields — out of scope for 0030.

## Implementation Notes

- The enum **value strings are the DB enum** values (snake_case); the GraphQL enum (Task 05) uses
  SCREAMING_SNAKE and maps to these.
- Keep normalization pure and total (no I/O); these helpers are unit-tested in Task 15 and reused by
  the resolvers (Task 07/08).
- Do not invent additional fields (no tags, no configurable types, no order linkage).

## Likely Files / Modules

- `packages/database/src/enums/partners.ts`, `packages/database/src/enums/index.ts`.
- `packages/validation/src/partners.ts`, `packages/validation/src/index.ts`.
- (Tests) `packages/validation/src/partners.test.ts` — see Task 15.

## Acceptance Criteria

- [ ] `partner_type` defines exactly the 10 values; `partner_status` and `partner_contact_status`
      define `active`/`archived`; all re-exported from `enums/index.ts`.
- [ ] Four Zod input schemas exist with the field rules above; updates are patch-style and require
      ≥ 1 field.
- [ ] Normalization helpers (website/email-domain/phone) trim, normalize, and null-out empties;
      email-domain lowercases and strips a leading `@`.
- [ ] Inferred input types exported and re-exported from the validation package index.
- [ ] No order/portal/token/contact-search fields introduced.

## Test Expectations

- [ ] Unit tests (Task 15): name length bounds; type/status enum acceptance/rejection;
      website/email-domain/phone normalization (incl. empty → null, `@` strip); patch-style update
      requires ≥ 1 field; contact `firstName` bounds and `email` validation when present.

## Validation

- [ ] `pnpm --filter @runsheet/validation typecheck`
- [ ] `pnpm --filter @runsheet/validation test` (after Task 15 adds tests)
- [ ] `pnpm typecheck`

## Permission / Security Notes

- None enforced here. Note explicitly: partner permission keys are **workspace-scoped** and belong
  in the permission catalog (Task 04), **not** in `OPERATIONAL_EVENT_PERMISSION_KEYS`.

## Activity Logging Notes

- None (no activity recorded here).

## Handoff Notes

- Task 03 imports the enums for `pgEnum` columns; Tasks 07/08 import the Zod schemas + normalization
  helpers; Task 05's GraphQL enums mirror these value sets.
