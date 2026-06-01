# 04. `event.activated` activity coverage

## Spec Section

[0028 §Activity Log](../../specs/0028-event-create-and-lifecycle.md).

## Goal

Ensure `event.activated` is documented and covered for both setup create and the existing backend activate path.

## Scope

- Keep the existing `event.activated` type and `activateEvent` emission.
- Add domain activity docs if missing.
- Ensure create-event integration tests assert `event.activated`.
- Ensure existing activate-event coverage asserts `event.activated`.

## Non-scope

- Dashboard activate UI. The create flow returns active and does not surface activation.

## Acceptance Criteria

- `docs/domains/activity.md` lists `event.activated`.
- API tests cover `event.activated` from create and from the existing activate path.
