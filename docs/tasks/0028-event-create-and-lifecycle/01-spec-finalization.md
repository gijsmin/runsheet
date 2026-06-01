# 01. Spec finalization

## Spec Section

[0028 §Decisions Applied](../../specs/0028-event-create-and-lifecycle.md).

## Goal

Record the resolved decisions that make the rest of 0028 implementation-ready. No code.

## Resolution

- `createEvent` is the selected mutation. No parallel setup mutation is added.
- `event.activated` is canonical and is emitted by the create transaction plus the existing backend activate path.
- `eventDateIndices: [Int!]` points at positions in the same payload's `dates` array.
- `guestlistIndices: [Int!]` points at positions in the same payload's `guestlists` array.
- Empty or omitted `guestlistIndices` means all guestlists and writes no `item_guestlists` rows.
- Duplicate date or guestlist indices are rejected.
- Copy from event is deferred and may render only disabled/ghost UI.
- Create-time banner upload is deferred because `event_image` upload requires an existing `eventId`.
- The screenshot set has five PNGs; `create-event.dates-validation.mobile.png` is not present.

## Scope

- Update the 0028 spec and task docs to match the resolved direction.
- Add `event.activated` to domain activity docs if missing.

## Non-scope

- Code, SDL, generated files, or tests.

## Acceptance Criteria

- Resolved decisions are listed in the spec.
- Task docs reference `createEvent`, not a separate setup mutation.
- Task docs do not include create-time image-file fields.
- Task docs use known status vocabulary.

## Handoff Notes

Tasks 02-16 assume these decisions are locked.
