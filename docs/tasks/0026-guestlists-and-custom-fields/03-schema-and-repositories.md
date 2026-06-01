# 03. Drizzle schema + repository factories

## Spec Section

[0026 §Data Model Changes](../../specs/0026-guestlists-and-custom-fields.md),
§Rollout/Migration Notes.

## Goal

Define the `guestlists` and `custom_fields` Drizzle tables, generate the
migration, and add repository factories with the batch lookups and active-count
helpers DataLoaders/billing gates will use.

## Dependencies

- 02 (enums + validation schemas).

## Scope

- `packages/database/src/schema/guestlists.ts` — table with columns from spec §Data Model Changes: `id`, `workspace_id`, `event_id` (FK cascade), `name`, `slug`, `code_prefix`, `description` nullable, `color` nullable, `sort_order`, `status` (default `active`), `briefing_template_id` (nullable, no FK constraint), `created_by_user_id`, `updated_by_user_id`, `archived_at`, `deleted_at`, `created_at`, `updated_at`. Indexes/constraints: unique `(event_id, slug)`, unique `(event_id, code_prefix)`, unique `(event_id, name)` case-folded; index `(event_id, status, deleted_at)`.
- `packages/database/src/schema/custom-fields.ts` — table with columns: `id`, `workspace_id`, `event_id`, `guestlist_id` (FK cascade), `label`, `key`, `type`, `required`, `sticky`, `sort_order`, `description` nullable, `options` jsonb nullable, `default_value` jsonb nullable, `portal_editable`, `status` (default `active`), audit + timestamps. Constraints: unique `(guestlist_id, key)`; index `(guestlist_id, status)` + `(guestlist_id, sort_order)`.
- Re-export from `packages/database/src/schema/index.ts`.
- Repository factories:
  - `packages/database/src/repositories/guestlists.repo.ts` — `create`, `findById`, `findByEventAndName`, `findByEventAndSlug`, `existsByEventAndCodePrefix`, `update`, `archive`, `restore`, `listForEvent`, `listByEventIds` (batch for DataLoader), `reorder`, `countActiveForEvent` (event-scoped, non-deleted, active rows only for `canCreateGuestlist`).
  - `packages/database/src/repositories/custom-fields.repo.ts` — `create`, `findById`, `findByGuestlistAndKey`, `update`, `archive`, `restore`, `listForGuestlist`, `listByGuestlistIds` (batch).
  - Register both in `packages/database/src/repositories/index.ts`.
- Generate migration with `pnpm db:generate`; commit generated SQL + meta.

## Non-scope

- Resolver wiring (Task 05).
- DataLoader implementations (Task 05).
- Dashboard plumbing (Tasks 07–09).

## Implementation Notes

- Follow the existing `events.repo.ts` and `event-dates.repo.ts` patterns (arrow factory, inline-promise for single-row writes, query-direct for multi-row reads).
- Repository factory methods carry one-line JSDoc.
- `briefing_template_id` is a plain `uuid` column with no FK — comment in the schema file referencing the Templates spec.
- Case-folded unique `(event_id, name)` uses Drizzle's expression index syntax (mirror existing patterns).
- `countActiveForEvent` must count only rows for the supplied event id where
  `status = active` and `deleted_at is null`; archived rows do not consume the
  plan limit.
- Do NOT call `getDb()` or import a global db inside repos.

## Likely Files / Modules

- `packages/database/src/schema/guestlists.ts`, `custom-fields.ts`, `index.ts`.
- `packages/database/src/repositories/guestlists.repo.ts`, `custom-fields.repo.ts`, `index.ts`.
- `packages/database/migrations/<generated>.sql` + meta snapshot.

## Acceptance Criteria

- Both tables created with all columns/constraints/indexes from the spec.
- Both repos exposed via `ctx.repos.guestlists` / `ctx.repos.customFields`.
- Guestlist repo exposes the active-count helper needed to replace the
  placeholder billing `canCreateGuestlist` implementation in Task 05.
- Generated migration applies cleanly to a fresh DB; `pnpm db:check` clean.
- `pnpm typecheck` clean.

## Test Expectations

- Repository integration tests (`*.integration.test.ts`) co-located beside repo files: create + per-event uniqueness collisions; batch lookups return rows grouped by parent id; soft-delete filter behavior; active-count behavior excluding archived/deleted rows.

## Permission / Security Notes

- Repositories are data-access only; no permission decisions inside repos (operating manual §7).

## Activity Logging Notes

- No activity recording in repos.

## Handoff Notes

- Task 04 references these table types in SDL mappers.
- Task 05 calls these repo methods from resolvers.
