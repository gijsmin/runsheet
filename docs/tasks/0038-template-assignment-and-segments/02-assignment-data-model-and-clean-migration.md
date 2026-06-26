# 02. Assignment data model and clean migration (0038A)

## Objective

Add the `template_assignments` table + `assignment_mode` enum, **backfill** existing
`guestlists.briefing_template_id` values into guestlist-level `briefing_page` assignments, and **drop the
column + its FK in the same pass**. `template_assignments` becomes the **only** source of truth — no
dual-write, no compat window. (Removing the app-code *usages* is task 04; this task + 04 land together.)

## Scope

1. `assignment_mode` enum (`use_template` / `disabled`).
2. `template_assignments` table (conventions + 3 partial unique indexes + 2 CHECKs).
3. **Inert** reserved `segment_id` column (nullable, no FK, unused by 0038A code).
4. Repository skeleton (types/read/write factory) for later tasks.
5. Single migration: create table → **backfill** from the legacy column → **drop `guestlists.briefing_template_id` + FK** (in that order). Remove the Drizzle `guestlists.briefingTemplateId` field so the schema matches the migration.

## Files likely touched

- `packages/database/src/enums/template-assignments.ts` (+ `enums/index.ts`).
- `packages/database/src/schema/template-assignments.ts` (+ `schema/index.ts`).
- `packages/database/src/schema/guestlists.ts` — **remove** the `briefingTemplateId` field + FK (schema must match the drop migration).
- `packages/database/src/repositories/template-assignments/{types,read,write}.ts` + `template-assignments.repo.ts`.
- `packages/database/migrations/**` — **generated DDL + user-authored backfill+drop** (write-fenced; not hand-edited).

## Implementation steps

1. Enum + table per conventions (uuid id; workspace/event cascade; `template_type` notNull; nullable `guestlist_id` cascade; inert `segment_id`; `mode` default `use_template`; `template_id` nullable FK→templates `restrict`; audit + timestamps).
2. Uniqueness — 3 partial unique indexes (event-default / guestlist / guestlist+segment); CHECKs (`segment_id ⇒ guestlist_id`; `mode='use_template' ⇔ template_id NOT NULL`); lookup index.
3. Repo skeleton (factory mirrors guestlists/templates): `findAssignmentBySlot`, `listAssignmentsForEventType`, batched resolve, upsert-by-slot, delete.
4. **Migration (single pass):** `pnpm db:generate` for the new table DDL; the **backfill → drop** of `guestlists.briefing_template_id` (copy non-null values into `(briefing_page, guestlist, segment=null, use_template, template_id)`, then `DROP COLUMN` + FK) is a custom migration whose SQL body is **user-authored**.

## Migration / backfill ownership (write-fence)

- Schema/migration generation is future implementation work (`drizzle-kit generate`).
- The **backfill + column-drop SQL must be authored/approved by the user**; the `migrations/` tree is write-fenced; do not hand-edit/apply migrations during task authoring.
- **Order matters:** create table → backfill → drop column/FK, so no data is lost.
- Migration state is non-standard (`_journal.json` `entries: []` over a squashed baseline). If `db:generate`/`db:check` behavior is unclear, **stop and record a task risk** — no ad-hoc decisions.

## Acceptance criteria

- [ ] One row per slot (3 partial unique indexes); both CHECKs reject invalid rows; `restrict` FK to templates.
- [ ] Existing `guestlists.briefing_template_id` values are **backfilled** into guestlist-level `briefing_page` assignments **before** the column is dropped.
- [ ] `guestlists.briefing_template_id` **column + FK are removed**; the Drizzle schema no longer declares the field.
- [ ] `segment_id` is present but inert (no FK, unread by 0038A code).

## Tests

- Covered in task 08 (unit: uniqueness + CHECKs; integration: backfill → column-removed).

## Dependencies

- **Depends on:** 01. **Blocks:** 03, 04, 06, 08. **Lands together with:** 04 (schema field + usage removal).

## Non-goals

- `segments` table, `attendees.segment_id`, composite FK (0038B, task 10).
- Resolver logic (03); GraphQL surface (06); removing field *usages* in app code (04).
- Any compat column / dual-write / computed field (this is a clean removal).

## Safety checks

- `template_assignments` is the **only** source of truth — no dual-write/compat column.
- `segment_id` stays inert in 0038A.
- No order/partner columns; no `briefing_pages` table.
- Backfill+drop SQL is **user-authored**; no migration hand-edits this task.
