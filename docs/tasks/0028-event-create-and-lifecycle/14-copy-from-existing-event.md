# 14. Copy from event deferred slice

## Spec Section

[0028 §Non-Goals / Out of Scope](../../specs/0028-event-create-and-lifecycle.md).

## Goal

Track the deferred copy-from-event idea without implementing it in the MVP create flow.

## Scope

- Create page may render a disabled/ghost Copy from event affordance.
- No query, mutation, picker, or clone behavior is implemented in 0028 MVP.

## Acceptance Criteria

- Copy from event cannot create or mutate data.
- No active code path depends on copy-from-event behavior.
