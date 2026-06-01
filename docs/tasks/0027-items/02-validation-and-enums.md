# 02. Validation package + enums

## Spec Section

[0027 §Data Model Changes](../../specs/0027-items.md),
§Validation Rules, §Permissions.

## Goal

Add the three new persisted enums under `packages/database/src/enums/`, the
Zod schemas under `@runsheet/validation`, and the matching permission-key
constants in both the validation package and API catalog.

## Status

Complete for the amended `2026-05-24` scope, including `quantityLimit` and
`guestlistIds`.

## Dependencies

- 01.

## Scope

- `packages/database/src/enums/item-category.ts` — `["access", "voucher", "logistics", "merch", "other"]` + union type.
- `packages/database/src/enums/item-applies-to-mode.ts` — `["specific_dates", "not_date_specific"]` + union.
- `packages/database/src/enums/item-status.ts` — `["active", "archived"]` + union.
- Re-export from enums index.
- In `@runsheet/validation`:
  - Add the six `item.*` permission keys to `OPERATIONAL_EVENT_PERMISSION_KEYS`.
  - Add `createItemInputSchema`, `updateItemInputSchema`, `reorderItemsInputSchema`.
  - Shared field schemas: `itemNameSchema` (1–80), `itemDescriptionSchema` (≤500 nullable), `itemColorSchema`, `itemIconSchema`.
  - `itemQuantityLimitSchema` (nullable positive integer; null = unlimited)
    and `guestlistIds` list validation.
  - `itemColorSchema`: nullable; trim whitespace; normalize empty strings to
    null; accept `#RGB` or `#RRGGBB`; normalize accepted values to uppercase
    `#RRGGBB` (max 7 chars); reject all other strings.
  - `itemIconSchema`: nullable; trim whitespace; normalize empty strings to
    null; accept `^[a-z][a-z0-9-]{0,39}$` (max 40 chars).
  - Refinement for applies-to-mode mutual exclusion (specific_dates requires non-empty date refs; not_date_specific rejects date refs).
  - `UpdateItemInput` is patch-style: at least one field required; omitted
    fields are unchanged; explicit null clears nullable fields; if
    `appliesToMode` is omitted, `eventDateIds` must be omitted; if
    `appliesToMode` is supplied, date scope is replaced according to the target
    mode.
- In `apps/api/src/core/permissions/permissions.constants.ts`, add the six
  `item.*` keys to the API permission catalog in the same task/commit as the
  validation package `OPERATIONAL_EVENT_PERMISSION_KEYS` update. The API
  catalog must be updated first or alongside validation because
  `EVENT_ELIGIBLE_KEYS` uses
  `OPERATIONAL_EVENT_PERMISSION_KEYS satisfies readonly PermissionKey[]`.
- Unit tests for the schemas.

## Non-scope

- Drizzle table definitions (Task 03).
- Resolver wiring (Task 05).
- Seeded role assignment and activity types (Task 06).

## Implementation Notes

- Mirror the `0026` validation pattern (Task 02 there).
- `createItemInputSchema` and `updateItemInputSchema` accept
  `eventDateIds: [ID!]?` only for date references. `eventDateIndices` is not a
  standalone Items GraphQL input; the `0028` nested create-event setup path owns
  any index-to-ID helper.
- Applies-to refinement: `SPECIFIC_DATES` requires non-empty unique
  `eventDateIds`; `NOT_DATE_SPECIFIC` rejects non-empty `eventDateIds`.
- `guestlistIds` omitted/empty means all non-deleted
  guestlists; non-empty lists must be unique UUIDs. Same-event, deleted,
  archived, and cross-workspace semantics are resolved in the
  resolver/repository layer.
- `quantityLimit` is optional/nullable; null means unlimited; non-null values
  must be positive integers.

## Likely Files / Modules

- `packages/database/src/enums/item-*.ts`, `index.ts`.
- `packages/validation/src/index.ts` (or `packages/validation/src/items.ts` if file grows).
- Co-located `*.test.ts`.

## Acceptance Criteria

- [x] Three enum modules + re-exports.
- [x] Six permission keys in the API catalog and `OPERATIONAL_EVENT_PERMISSION_KEYS`
  in one typecheckable change.
- [x] Three input schemas + shared field schemas exported.
- [x] Unit tests cover length, nullable description, applies-to refinement,
  exact item color and item icon normalization and rejection cases, duplicate date ID
  rejection, update patch/date-scope replacement semantics, and
  rejection/absence of standalone `eventDateIndices`.
- [x] `pnpm typecheck` clean.
- [x] After amended spec re-approval, add/update validation tests for
  `quantityLimit` null/unlimited, positive integers, zero/negative/decimal
  rejection, `guestlistIds` duplicate rejection, and update patch semantics
  where omitted preserves targeting while explicit empty list means all
  non-deleted guestlists.

## Test Expectations

- `*.test.ts` for schema refinements.

## Permission / Security Notes

- Key strings must match the API catalog spelling added in this task.

## Activity Logging Notes

- None.

## Handoff Notes

- Task 03 imports the enum value arrays.
- Task 05 imports the input schemas.
- Task 06 reuses the permission-key strings.
- Task 03 may import and use the amended schemas; same-event guestlist checks
  remain repository/resolver work.

## Completed Implementation Checklist

- [x] Added persisted item enum value arrays/types in
  `packages/database/src/enums/item-category.ts`,
  `packages/database/src/enums/item-applies-to-mode.ts`, and
  `packages/database/src/enums/item-status.ts`.
- [x] Re-exported item enum values/types from
  `packages/database/src/enums/index.ts`.
- [x] Added item input schemas and shared field schemas in
  `packages/validation/src/items.ts`.
- [x] Re-exported item validation schemas/types from
  `packages/validation/src/index.ts`.
- [x] Added `item.view`, `item.create`, `item.update`, `item.archive`,
  `item.restore`, and `item.reorder` to
  `packages/validation/src/operational-event-permissions.ts`.
- [x] Added matching API permission catalog entries in
  `apps/api/src/core/permissions/permissions.constants.ts`.
- [x] Added focused unit tests for enum exports, validation schemas, duplicate
  ID rejection, `eventDateIndices` rejection, and permission catalog behavior.
- [x] Added `quantityLimit` and `guestlistIds` to `createItemInputSchema` and
  `updateItemInputSchema`.
- [x] Re-exported `itemQuantityLimitSchema` from
  `packages/validation/src/index.ts`.
- [x] Added focused unit tests for `quantityLimit` null/unlimited, positive
  integers, zero/negative/decimal/non-number rejection, and create/update patch
  semantics.
- [x] Added focused unit tests for `guestlistIds` omitted/empty/valid UUID
  lists, duplicate rejection, malformed ID rejection, and update patch
  semantics.

## 2026-05-24 Clarification Follow-up

- [x] Add `quantityLimit` to `createItemInputSchema` and
  `updateItemInputSchema`.
- [x] Add `guestlistIds` to `createItemInputSchema` and
  `updateItemInputSchema`, with duplicate ID rejection and update semantics:
  omitted preserves existing targeting; explicit `[]` means all non-deleted
  guestlists.
- [x] Add focused unit tests for the new field semantics before Task 03
  continues.
