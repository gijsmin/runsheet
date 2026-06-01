# 02. Enums, validation schemas, and permission key constants

Status: **not started**

## Spec Section

[0029 §Data Model Changes](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md)
(enums), §Validation Rules, §Permissions.

## Goal

Add the three new pg enums, the Zod input schemas, **new attendee-value
validators**, and the 14 event-scoped permission **key constants** that the schema,
resolvers, and dashboard build on.

## Dependencies

- 01 (decisions: assigned-items minimal subset, email optional, status surface).

## Scope

- **Enums** — `packages/database/src/enums/attendees.ts` (re-exported from
  `packages/database/src/enums/index.ts`), following the `pgEnum` + `as const`
  values + derived union pattern in `packages/database/src/enums/guestlists.ts`:
  - `attendee_status`: `pending`, `approved`, `declined`.
  - `attendee_source`: `internal`, `order_portal` (canonical MVP set; this spec only
    ever writes `internal`).
  - `assigned_item_status`: `pending`, `approved`, `declined`, `revoked` (full domain
    set stored now for forward-compat).
- **Validation schemas** in `@runsheet/validation` (new
  `packages/validation/src/attendees.ts`, exported from
  `packages/validation/src/index.ts`):
  - `createAttendeeInputSchema` (guestlistId, name [1–120 trimmed], email [optional,
    email format when present], customFieldValues).
  - `updateAttendeeInputSchema` — patch-style: omitted fields unchanged, at least one
    field required, nullable `email` cleared with explicit null.
  - `setAttendeeCustomFieldValuesInputSchema`.
  - note input (`body` 1–4000 trimmed), related input (`relationType` optional,
    trimmed, and restricted to `attendeeRelationTypeKeys`; free-text labels are
    rejected), assign-item input (`itemId`, optional `eventDateId`, `quantity` ≥ 1).
  - **New attendee-value validators** — add a `normalizeAttendeeCustomFieldValue`
    (or equivalent) helper. The existing `normalizeCustomFieldDefaultValue`
    (`packages/validation/src/guestlists.ts:425`) validates **definition default
    values, not attendee-entered values**, so do **not** call it directly for
    attendee input; instead reuse only its per-type *rules* (text / long_text /
    email / phone / number / date / select / multi_select / checkbox) in the new
    helper.
  - **Display-ID helpers** — add pure `formatAttendeeDisplayId(codePrefix,
    displayNumber)` and `parseAttendeeDisplayId(value)` helpers in
    `packages/validation/src/attendees.ts`. Both API and dashboard import these
    from `@runsheet/validation`; do **not** share code from `apps/api` into the
    dashboard. Parsing splits on the last hyphen, requires a positive integer
    display number, preserves the prefix for diagnostics only, and accepts stale
    prefixes at lookup time.
- **Permission key constants** — add the 14 keys to `OPERATIONAL_EVENT_PERMISSION_KEYS`
  in `@runsheet/validation`: `attendee.view`, `attendee.create`, `attendee.update`,
  `attendee.delete`, `attendee.restore`, `attendee.approve`, `attendee.decline`,
  `attendee.change_guestlist`, `attendee.notes.view`, `attendee.notes.manage`,
  `attendee.related.view`, `attendee.related.manage`, `attendee.activity.view`, and
  the **new** `item.assign` (existing `item.*` are item-definition only).

## Non-scope

- Tables/migration (Task 03), catalog category + seeded roles (Task 04), SDL/codegen
  (Task 05).
- **Assigned-items boundary:** the enum stores the full forward-compat set, but no
  schema/validation in 0029 may drive a request/approval/revocation flow — only
  `approved` create + soft-delete remove are exercised.

## Implementation Notes

- Enum value arrays and derived TS unions mirror `guestlists.ts` exactly; export the
  values array (for Drizzle) and the union type (for app code).
- The new attendee-value validator returns a normalized value or a typed error per
  field type, ready for the resolver to validate against the attendee's active
  guestlist fields (Task 08).
- Keep `attendee_source` writes locked to `internal` at the validation boundary;
  inputs must not accept `source` (enforced again at the SDL boundary in Task 05).

## Likely Files / Modules

- `packages/database/src/enums/attendees.ts`, `packages/database/src/enums/index.ts`.
- `packages/validation/src/attendees.ts`, `packages/validation/src/index.ts`.
- `packages/validation/src/attendees.test.ts` (new unit tests).

## Acceptance Criteria

- [ ] Three enum value arrays + derived union types exist and are re-exported from
      `packages/database/src/enums/index.ts`.
- [ ] Zod input schemas implemented (create/update/set-values/note/related/assign).
- [ ] `normalizeAttendeeCustomFieldValue` (new) validates attendee-entered values per
      field type, reusing the 0026 per-type rules (not the definition-default helper).
- [ ] `formatAttendeeDisplayId` and `parseAttendeeDisplayId` exist in
      `@runsheet/validation` and are safe for both API and dashboard imports.
- [ ] 14 permission keys (13 `attendee.*` + `item.assign`) added to
      `OPERATIONAL_EVENT_PERMISSION_KEYS`.
- [ ] Inputs never accept `source`, order, or portal fields.

## Test Expectations

- [ ] Unit tests for the attendee-value validator: required vs optional, `null` vs
      empty string, `select` value-in-options, `multi_select` subset, `checkbox`
      explicit boolean, number/date/email/phone format.
- [ ] Unit tests for `updateAttendeeInputSchema` patch behavior (at-least-one-field,
      explicit-null email clear).
- [ ] Unit tests for display-ID format/parse: normal ID, last-hyphen split,
      malformed IDs, non-positive numbers, and stale-prefix acceptance by callers.

## Validation

- [ ] `pnpm --filter @runsheet/validation test`
- [ ] `pnpm typecheck`

## Permission / Security Notes

- Defines the key strings only; enforcement is in resolvers (Task 06/07/08). Keys
  are added to the catalog + seeded roles + dashboard allowlist in Task 04.

## Activity Logging Notes

- None (no activity recorded in validation/enum code).

## Handoff Notes

- Task 03 imports the enums; Tasks 05/07/08 import the Zod schemas and the value
  validator; Tasks 06/09/10 import the display-ID helpers; Task 04 adds the same
  keys to the catalog and seeded roles.
