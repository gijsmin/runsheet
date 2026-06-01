# 02. Validation package + enums

## Spec Section

[0026 §Data Model Changes](../../specs/0026-guestlists-and-custom-fields.md),
§Validation Rules, §Permissions.

## Goal

Add the three new persisted enums under `packages/database/src/enums/` and the Zod schemas + permission-key constants under `@runsheet/validation` so the schema and resolvers can import a single source of truth.

## Context

`packages/validation` may own portable validation constants shared with the dashboard. It must not import API DB enums or server-only modules (per operating manual §12). Persisted enum value arrays live in `packages/database/src/enums/`; Drizzle schema files import them for `pgEnum`/columns.

## Dependencies

- 01 (spec finalization resolves role-assignment naming and `briefing_template_id` decision).

## Scope

- New file `packages/database/src/enums/guestlist-status.ts` — `["active", "archived"]` value array + TypeScript union type.
- New file `packages/database/src/enums/custom-field-type.ts` — `["text", "long_text", "email", "phone", "number", "date", "select", "multi_select", "checkbox"]` + union.
- New file `packages/database/src/enums/custom-field-status.ts` — `["active", "archived"]` + union.
- Re-export from `packages/database/src/enums/index.ts`.
- In `@runsheet/validation`:
  - Add the eight new `guestlist.*` permission keys to `OPERATIONAL_EVENT_PERMISSION_KEYS`.
  - Add `createGuestlistInputSchema`, `updateGuestlistInputSchema`, `reorderGuestlistsInputSchema`, `createCustomFieldInputSchema`, `updateCustomFieldInputSchema`, `reorderCustomFieldsInputSchema`, plus shared field schemas (`guestlistNameSchema`, `guestlistSlugSchema`, `guestlistCodePrefixSchema`, `customFieldKeySchema`, `customFieldOptionsSchema`).
  - Unit tests for the schemas (length limits, `code_prefix` normalization, color validation, option value generation/collision validation, default-value validation, key freezing).

## Non-scope

- Drizzle table definitions (Task 03).
- Resolver wiring (Task 05).
- Permission-catalog `permissions.constants.ts` entries on the API side (Task 06 — but the validation-package list is authoritative for the event-permission union).

## Implementation Notes

- Follow the existing pattern in `packages/database/src/enums/event-status.ts` (value array + union type, exported by name).
- Validation schemas mirror `eventNameSchema` / `eventSlugSchema` from `packages/validation/src/index.ts`.
- `code_prefix` schema: exactly 3 chars, `[A-Z0-9]{3}`; transformer trims and uppercases on parse.
- `color` schema accepts nullable `#RGB` or `#RRGGBB` and normalizes non-null values to `#RRGGBB`.
- `customFieldOptionsSchema` accepts `Array<{ value: string; label: string; sortOrder?: number }>` with stable `value` requirement (`^[a-z0-9_]{1,60}$`, unique per field).
- Add a shared option-value generator that derives lowercase snake_case values from labels and adds numeric suffixes for collisions.
- Add default-value refinements for each field type; select/multi-select defaults must reference current option values.

## Likely Files / Modules

- `packages/database/src/enums/guestlist-status.ts`, `custom-field-type.ts`, `custom-field-status.ts`, `index.ts` (re-exports).
- `packages/validation/src/index.ts` (or split into `packages/validation/src/guestlists.ts` if file grows past 200 lines).
- Co-located `*.test.ts` for schema unit tests.

## Acceptance Criteria

- Three new enum modules exist with value arrays + TypeScript union types; re-exported from the enums index.
- Eight new permission keys added to `OPERATIONAL_EVENT_PERMISSION_KEYS`.
- Six new input schemas + shared field schemas exported from `@runsheet/validation`.
- Unit tests cover length, format, color, options, default values, and required/optional cases.
- `pnpm typecheck` clean; `pnpm test` for the validation package passes.

## Test Expectations

- `packages/validation/src/*.test.ts` — name length, slug normalization, code_prefix uppercasing, color validation, option generation/collisions/stable-value enforcement, default-value validation, checkbox required semantics, options-required-on-select refinement.

## Permission / Security Notes

- The permission keys added here flow into the event-permission union used by `requireEventPermission`; spelling must match the API catalog added in Task 06 exactly.

## Activity Logging Notes

- No activity changes (Task 06).

## Handoff Notes

- Task 03 imports the new enum value arrays for `pgEnum` definitions.
- Task 05 imports the input schemas at the top of each resolver file.
- Task 06 reuses the permission-key strings.
