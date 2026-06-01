# 02. Validation package - createEventInputSchema

## Spec Section

[0028 §Validation Rules](../../specs/0028-event-create-and-lifecycle.md).

## Goal

Replace the minimal event-create validation with the full setup `createEventInputSchema` and focused unit tests.

## Dependencies

- 01.
- Existing guestlist and item validation helpers.

## Scope

- Add or update event validation schemas in `@runsheet/validation`:
  - Event basics: `name`, `description`, `location`, `timezone`, `slug`.
  - Dates: `startsAt`, `endsAt`, `name`, `isShowDay`; require at least one date and at least one Show day; require `endsAt > startsAt`.
  - Guestlists: reuse existing guestlist name, description, and color validation; require at least one.
  - Items: reuse existing item name, description, category, applies-to mode, color, icon, and quantity-limit schemas.
  - Item `eventDateIndices`: required non-empty unique valid indices for `SPECIFIC_DATES`; rejected when non-empty for `NOT_DATE_SPECIFIC`.
  - Item `guestlistIndices`: optional unique valid indices; omitted or empty is accepted.
- Export the updated `createEventInputSchema`.
- Add `packages/validation/src/create-event.test.ts` or equivalent focused tests.

## Non-scope

- Resolver transaction behavior.
- Dashboard form helpers.

## Acceptance Criteria

- Unit tests cover required name, max name length, timezone required, dates minimum, Show day minimum, date ordering, guestlists minimum, optional empty items, date index validation, guestlist index validation, and all-guestlists semantics.
- Validation package typecheck and focused tests pass.

## Handoff Notes

Task 03 imports `createEventInputSchema`.
