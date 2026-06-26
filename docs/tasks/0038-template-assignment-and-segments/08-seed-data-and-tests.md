# 08. Seed data and tests (0038A)

## Objective

Make seeded briefings actually render via the assignment model, and prove 0038A end-to-end: backfill +
column removal, resolver precedence (no legacy fallback), seam delegation, event-default exclusion,
workspace isolation, and a clean post-0038A repo-wide search.

## Scope

1. **Seeder:** create guestlist-level `briefing_page` `template_assignments` rows directly for seeded guestlists.
2. Unit + integration tests.
3. The post-0038A search/removal verification.

## Files likely touched

- `packages/database/src/seed/app/templates.ts` (+ `seed/data.ts`) — seed assignments directly.
- `apps/api/src/modules/templates/**/*.test.ts` + `*.integration.test.ts`.
- `packages/database/src/repositories/template-assignments/**/*.test.ts`.
- `apps/api/src/modules/briefing/render/*.integration.test.ts` (seam regression).
- `packages/database/src/seed/app/*.integration.test.ts` (seed-resolution).

## Implementation steps / coverage

1. **Seeder:** after the briefing-page template + guestlists exist, upsert a guestlist-level `briefing_page` assignment per seeded guestlist. **Do not** write `guestlists.briefing_template_id` (it is gone). **Do not** seed event-default. Idempotent + workspace/event-scoped.
2. **Unit:** precedence + fall-through + `disabled` matrix; `includeEventDefault` defaults false; slot uniqueness (3 partial unique indexes); CHECKs; resolution-source values (no `legacy_column`).
3. **Integration (`TEST_DATABASE_URL`):**
   - **Migration/backfill:** existing column values backfilled into assignments; the column is **gone** afterward.
   - **Resolver:** most-specific usable; `disabled` stop; unusable fall-through; **no legacy fallback**.
   - **Seam:** delegates to `resolveTemplate`; 0037 outcomes preserved; event-default excluded.
   - **Seed/reset:** after seeding, a seeded attendee's briefing resolves to a usable template via `template_assignments`; seeder is idempotent.
   - **Workspace isolation:** cross-workspace/cross-event rows never returned.
   - Activity `template.assignment_set/cleared`; **no raw `access_key`** in any new surface.
4. **Search/removal:** assert no live `briefing_template_id`/`briefingTemplateId`, no `FEATURE_LEGACY_FALLBACK`, no `legacy_column`.
5. **Dashboard:** matrix set/clear/disable; disabled event-default row; archive-impact warning.

## Acceptance criteria

- [ ] Seeder creates guestlist-level `briefing_page` assignments directly (no column writes, no event-default) and is idempotent; a seeded attendee's briefing resolves via `template_assignments`.
- [ ] Backfill verified + column removed; resolver/seam/event-default/workspace-isolation covered.
- [ ] No legacy fallback; no live `briefing_template_id`/`briefingTemplateId`; no `FEATURE_LEGACY_FALLBACK`; no `legacy_column`.
- [ ] `access_key` never exposed by the new surfaces.

## Tests

- This task **is** the seed + test layer for 0038A.

## Dependencies

- **Depends on:** 02–07. **Blocks:** — (final 0038A task).

## Non-goals

- Segment tests / segment seed data (0038B/0038C — only after OQ-B).

## Safety checks

- Seeder writes **assignments only** — never `briefing_template_id`, never event-default.
- Explicit **workspace-isolation**, **no-raw-key**, and **no-legacy** assertions.
- Integration suites need `TEST_DATABASE_URL` (disposable PG on 55432) or they silently skip.
- Backfill/drop SQL is user-authored; tests don't hand-apply migrations beyond the standard test-DB setup.
