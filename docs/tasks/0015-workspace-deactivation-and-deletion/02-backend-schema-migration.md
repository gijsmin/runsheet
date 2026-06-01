# 02. Backend schema migration

## Goal

Add the two nullable lifecycle columns documented in
[0015 §Data Model Changes](../../specs/0015-workspace-deactivation-and-deletion.md).

## Dependencies

- Task 01 (docs amendments).

## Scope

- Add two columns to the `workspaces` Drizzle schema:
  - `deactivated_at: timestamp({ withTimezone: true }).nullable()`
  - `deactivated_by: uuid().nullable().references(() => users.id, { onDelete: 'set null' })`
- Generate the corresponding Drizzle migration with
  `pnpm db:generate` (or the equivalent repo command).
- Verify the migration file:
  - both columns are nullable
  - no default values other than `NULL`
  - the FK is `ON DELETE SET NULL`
  - no `workspaces.status` enum is created
- Do not add indexes in MVP. The central guard reads
  `workspaces.deactivated_at` per workspace request via the
  existing repository path; an index across the workspaces table
  is only worthwhile if a future query needs to enumerate
  deactivated workspaces, which 0015a does not.

## Non-scope

- Resolver changes (task 03+).
- Repository helper changes beyond what the schema generator
  produces.
- Permission catalog updates.
- Activity type registry updates.

## Implementation Notes

- Drizzle migration filenames are sequentially numbered; let the
  generator pick the slot.
- Verify that running migrations on a fresh database followed by
  rollback leaves `workspaces` clean (column-add migrations are
  trivially reversible; document the rollback in the PR
  description).
- No data backfill is required; all existing workspace rows remain
  active with both columns `NULL` by default.
- Do not introduce `workspaces.status`; the lifecycle is captured
  solely by `deactivated_at`. The previously-documented exclusion
  in 0001 was lifted by task 01.

## Likely Files / Modules

- `apps/api/src/db/schema/workspaces.ts`
- `apps/api/src/db/migrations/<NNNN>_*.sql` (generated)

## Acceptance Criteria

- The two columns exist on the `workspaces` table in the schema
  and the generated migration.
- The migration applies cleanly on an empty database and on a
  database populated by the existing test fixtures.
- No `workspaces.status` column or enum exists.
- No new indexes are added.

## Test Expectations

- Migration applies cleanly in CI (existing migration test, if
  any, already covers this).
- No new tests in this task; the columns are exercised by tasks
  04–08.

## Permission / Security Notes

- N/A (schema only).

## Activity Logging Notes

- N/A in this task.

## Handoff Notes

- Task 03 extends the central authorization helper to read the
  new column.
- Tasks 04 / 05 write to the new columns.
