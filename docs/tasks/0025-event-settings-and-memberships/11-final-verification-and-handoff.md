# 11. Final verification and handoff

## Spec Section

[0025 §Rollout/Migration Notes](../../specs/0025-event-settings-and-memberships.md),
§Test Plan.

## Objective

Run final verification, confirm generated artifacts and migrations are clean, and
prepare the implementation handoff.

## Dependencies

- Task 10.

## Files Likely Affected

- No source changes expected, except fixes filed back to owning tasks.
- Generated files only if codegen was legitimately required by earlier tasks.

## Concrete Implementation Steps

- Run `pnpm codegen:check`.
- Run `pnpm typecheck`.
- Run targeted dashboard helper tests, for example:
  `pnpm --filter @runsheet/dashboard test -- src/modules/events/lib/event-settings-autosave.test.ts src/modules/events/lib/event-date-form.test.ts src/modules/events/lib/event-date-chip.test.ts`
- Run targeted backend integration tests for any changed backend paths, for
  example:
  `pnpm --filter @runsheet/api test:integration -- src/modules/events/memberships/resolvers.integration.test.ts src/modules/events/dates/resolvers.integration.test.ts src/modules/events/resolvers.integration.test.ts`
- Run `pnpm test` after dashboard or shared helper changes.
- Run `pnpm test:integration` after any backend authorization, repository,
  resolver, invitation, or activity changes.
- Run `pnpm db:check` if any database schema or migration file changed. If no DB
  files changed, record that no DB drift command was required.
- Run `pnpm verify` before merge. If local services make it impossible, record
  the exact narrower commands run and the missing prerequisite.
- Confirm no manual edits to generated files:
  - `apps/api/generated/`;
  - `apps/dashboard/graphql-env.d.ts`;
  - `apps/dashboard/src/routeTree.gen.ts`;
  - `packages/database/migrations/`.
- Confirm no stale v1 components/imports remain unless intentionally retained.
- Confirm docs/tasks reflect any Task 00 decisions and implementation deviations.
- Summarize:
  - tasks completed;
  - checks run;
  - remaining risks;
  - manual QA evidence;
  - any follow-up issues.

## Acceptance Criteria

- Required verification commands pass or failures are documented with owner and
  reason.
- Any skipped broad command has a concrete prerequisite/blocker documented, not
  a generic "not practical" note.
- No generated drift remains.
- No unexpected database migration exists.
- The implementation matches locked spec/task behavior.
- Any unresolved product questions are documented as follow-up, not silently
  implemented.

## Testing Requirements

- This task is the final verification gate.

## Risks / Edge Cases

- `pnpm verify` may require services such as Postgres; if it cannot be run, state
  exactly which narrower commands were run instead.
- Generated drift from route changes must be fixed through codegen, never by
  hand.

## Permission Keys Touched

Reconfirm final behavior for:

- `event.view`
- `event.update`
- `event.settings.manage`
- `event.members.manage`

## Activity Log Entries

Reconfirm no new activity types were introduced. Existing entries only:

- `event.updated`
- `event.image_added`
- `event.image_changed`
- `event.image_removed`
- `event.date_created`
- `event.date_updated`
- `event.date_removed`
- `event.membership_granted`
- `event.membership_revoked`

## Handoff Notes

On green verification, the feature can proceed to final review and the spec can
be promoted according to the team's review process.
