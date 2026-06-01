# 11. Bottom action and readiness

## Spec Section

[0028 §UI Notes](../../specs/0028-event-create-and-lifecycle.md).

## Goal

Add pure create-event helpers, the sticky footer, and the submit flow.

## Dependencies

- 07, 08, 09, 10.

## Scope

- Create helpers under `apps/dashboard/src/modules/events/create-event/`:
  - `types.ts`
  - `constants.ts`
  - `test-builders.ts`
  - `create-event-readiness.ts` plus tests
  - `create-event-date-overlaps.ts` plus tests
  - `create-event-payload.ts` plus tests
- Readiness states are exactly `empty`, `basics`, `validation`, `dates`, `ready`, `items`.
- Readiness copy:
  - `empty`, `basics`: "Add an event name, one Show day, and one guestlist to create this event."
  - `validation`: "Fix the date issues above to create this event."
  - `dates`: "Add at least one guestlist to create this event."
  - `ready`, `items`: "Ready to create. Items can be changed later."
- Payload builder maps date row IDs to `eventDateIndices`, maps guestlist row IDs to `guestlistIndices`, omits all-guestlists indices, omits empty optional fields, and omits empty items.
- Footer has readiness text, Create event button, loading state, and inline failure alert.
- Failure preserves form state.

## Non-scope

- Backend mutation behavior.
- Create-time image upload.

## Acceptance Criteria

- Footer enables Create event only for `ready` and `items`.
- Helper tests cover all readiness states, index mapping, all-guestlists omission, and optional-field cleanup.
