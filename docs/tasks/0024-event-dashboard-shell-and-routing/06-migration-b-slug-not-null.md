# 06. Migration B — `events.slug` → `NOT NULL`

## Spec Section

[0024 §Data Model Changes](../../specs/0024-event-dashboard-shell-and-routing.md)
(Migration B), §Rollout/Migration Notes.

## Goal

Flip `events.slug` to `NOT NULL` once the greenfield implementation guarantees
every event row is created with a slug. The plain unique index already exists
from Migration A and is unchanged here.

## Context

Two-phase nullable-to-NOT-NULL is done with a second schema edit + generate run.
Migration A (Task 03) added the nullable column and the unique index;
`createEvent` and seed/test paths populate rows with slugs. The only remaining
diff is the column nullability, so `pnpm db:generate` should emit an
`ALTER COLUMN slug SET NOT NULL` migration and nothing else.

## Dependencies

- Task 04 (new rows get slugs).
- Task 05 is explicitly dropped for the current greenfield implementation.

## Scope

- In `packages/database/src/schema/events.ts`: change `slug: text("slug")` →
  `slug: text("slug").notNull()`. Leave the `events_workspace_slug_unique`
  index declaration unchanged.
- Run `pnpm db:generate`; commit the generated Migration B SQL + `meta/`
  snapshot. Do not hand-edit.
- Verify the generated migration only sets `NOT NULL` (does not attempt to
  re-create or alter the existing unique index).

## Non-scope

- Any code, resolver, or dashboard change.
- Re-deriving or changing slugs (Tasks 04/05 own writes).

## Implementation Notes

- The `Event` insert type (`NewEvent`) becomes `slug`-required after this; ensure
  the only insert paths (`createEvent` via `createIfSlugAvailable` /
  supplied-slug, and any seed/test factories) always provide a slug. Check
  `packages/database` seed factories and API test factories for event inserts
  that omit `slug` and fix them as part of this task.
- Fresh CI/test DBs: Migration A then Migration B apply on an empty table, so
  `NOT NULL` succeeds with no rows; integration tests create events via
  `createEvent` (which writes slugs).

## Likely Files / Modules

- `packages/database/src/schema/events.ts`
- `packages/database/migrations/*` + `meta/*` (generated Migration B)
- Event seed/test factories that insert events (ensure `slug` provided)

## Acceptance Criteria

- Migration B is generated (not hand-edited) and applies cleanly in the current
  greenfield migration sequence, leaving `events.slug` `NOT NULL` with the
  existing unique index intact.
- `pnpm db:generate` produces no further drift after this change (schema matches
  migrations).
- All event-insert code paths supply a `slug`.

## Test Expectations

- DB-backed migration smoke (if the repo has one): apply all migrations to a
  fresh DB, create an event, confirm `slug` is present and `NOT NULL` is
  enforced (insert without slug fails at the type/DB layer).
- Existing event integration tests continue to pass (they create events through
  `createEvent`).

## Permission / Security Notes

- None beyond the standard migration discipline.

## Activity Logging Notes

- N/A.

## Rollback / Cleanup Notes

- Rollback = revert the `.notNull()` schema change and drop Migration B (the
  column stays nullable; the unique index from Migration A remains and is
  harmless). No data loss — slugs persist.
- **Deployment ordering is mandatory:** never deploy Migration B into an
  environment with legacy event rows that lack slugs, or the `NOT NULL` alter
  fails. Current release sequence: Migration A -> Migration B.

## Handoff Notes

- With `slug` guaranteed non-null on every row, Task 07 can safely expose the
  non-null `Event.slug` output field and `eventBySlug`.
