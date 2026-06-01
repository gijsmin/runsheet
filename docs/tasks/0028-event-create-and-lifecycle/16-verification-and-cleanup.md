# 16. Verification and cleanup

## Spec Section

[0028 §Rollout/Migration Notes](../../specs/0028-event-create-and-lifecycle.md).

## Goal

Final gate sweep before merging the Create Event v13 flow.

## Dependencies

- 01–13 and 15. Task 14 is a deferred post-MVP slice and is not required for the MVP verification gate.

## Scope

- `pnpm codegen` regenerates artifacts; `pnpm codegen:check` clean.
- `pnpm db:check` clean (no schema changes here, but verify).
- `pnpm typecheck` clean.
- `pnpm test` + `pnpm test:integration` green.
- `pnpm verify` green.
- Confirm `UnfinishedRouteState` placeholder is removed from `events/new.tsx`.
- Confirm no `$eventId` references remain in newly added code (the route uses `$eventSlug` per `0024`).
- Confirm no broad `utils.ts` / `helpers.ts` files added; helpers live in `…/events/lib/<specific-name>.ts`.
- Confirm one resolver per file under `apps/api/src/modules/events/mutations/`.
- Confirm `module.ts` exports only the resolver slice + routes plugin.
- Confirm DataLoader files use folder-scoped names.
- Confirm the lifecycle menu's "Edit in Settings" link points to the correct route.
- Run a final manual QA pass per Task 15 on the merged branch.

## Non-scope

- Any new features or refactors.

## Implementation Notes

- This is a final gate, not a polish pass. Any drift becomes a follow-up task.

## Likely Files / Modules

- Repo-wide verify commands.

## Acceptance Criteria

- All gates green.
- Placeholder removed.
- Manual QA pass on merged branch.

## Test Expectations

- N/A (verification only).

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- After merge, the Create Event v13 design is shipped. The "Copy from existing event" slice (Task 14) remains deferred unless prioritized.
