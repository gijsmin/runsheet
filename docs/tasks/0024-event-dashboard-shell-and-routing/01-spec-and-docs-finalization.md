# 01. Spec and domain/convention docs finalization

## Spec Section

[0024 §Status](../../specs/0024-event-dashboard-shell-and-routing.md),
§Decisions Applied, §Data Model Changes, §API or Handler Changes,
§UI Notes, §Open Questions, §Rollout/Migration Notes.

## Goal

Apply the minor, in-boundary clarifications surfaced by the readiness pass so
the spec is plan-stable, and amend the two source-of-truth docs the spec says
it owns (`docs/domains/events.md`, `docs/ai/CONVENTIONS.md`). No code.

## Context

`0024` introduces an event `slug`. `docs/domains/events.md` does not currently
model it (the word "slug" never appears there), and `docs/ai/CONVENTIONS.md`
documents no slug convention. The spec is `draft`; a few wording details would
otherwise cause incorrect implementation:

- The spec's `eventBySlug` step 4 says "`requireEventPermission(ctx, …)`; on
  failure return `null`," but `requireEventPermission`
  (`apps/api/src/modules/events/helpers/permissions.ts`) **throws `FORBIDDEN`**.
  Returning `null` requires a non-throwing permission check, exactly like
  `apps/api/src/modules/workspaces/queries/workspace-by-slug.ts`.
- Removing `events/$eventId.tsx` also removes today's `events/new` create
  placeholder (the `eventId === "new"` branch). The decision (recorded with the
  team) is to **preserve it as a static placeholder**.
- Three Open Questions are non-blocking and need a recorded resolution so task
  planning is stable.

## Dependencies

- None (first task; docs only). All later tasks assume these decisions.

## Scope

### Spec clarifications (minor wording / scope only — no boundary expansion)

1. **`eventBySlug` permission step:** reword §"API or Handler Changes" step 4 to
   resolve the event permission **union non-throwingly** and return `null` when
   `event.view` is absent (mirror `workspace-by-slug.ts`'s
   `permissions.has("workspace.view")`); do **not** call the throwing
   `requireEventPermission`.
2. **Repository method name:** change the example
   `findActiveByWorkspaceAndSlug` → `findNonDeletedByWorkspaceAndSlug`
   throughout §"Data Model Changes" (avoids confusion with event status
   `ACTIVE`; the method excludes soft-deleted rows but does **not** filter
   `status`).
3. **Migration split:** state explicitly that **Migration A adds the nullable
   `slug` column and the plain unique index `(workspace_id, slug)`** (Postgres
   NULLs are distinct -> multi-NULL-safe; the index is required for
   `INSERT ... ON CONFLICT` and concurrent-create protection), and **Migration B
   only flips the column to `NOT NULL`** in the current greenfield sequence.
4. **`events/new`:** in §"UI Notes" route tree, add that removing
   `events/$eventId.tsx` must **preserve the `events/new` create entry point**
   via a static `events/new.tsx` placeholder (the existing
   `UnfinishedRouteState` create variant) and repoint the two existing links;
   real create UI remains `0028`.
5. **Empty-normalized slug rule:** in §"Validation Rules", add that a name (or
   explicit slug) that normalizes to an empty string falls back to the shared
   slug-base fallback for the **generated** path (reusing `toWorkspaceSlugBase`,
   which already returns a fallback constant), while an **explicit** slug that
   would normalize to empty/invalid is rejected as `INVALID_INPUT` at the schema
   boundary (never `SLUG_TAKEN` / `SLUG_RESERVED`).
6. **Open Questions → resolved decisions:** move the three Open Questions to
   resolved/Decisions Applied:
   - No slug backfill/runbook is needed for the current greenfield sequence.
   - Mobile event nav reuses the existing shadcn `SidebarTrigger` / sidebar
     pattern (no new design-system control).
   - `activateEvent` activity coverage is deferred to `0028` (not in `0024`).
7. **Status:** keep `draft` or bump to `ready-for-review`; do **not** set
   `approved`.

### `docs/domains/events.md` amendments

- **Data Model Notes → Event Record:** add `slug` (text, workspace-unique,
  human-readable URL identifier; UUID `id` stays canonical and is the only
  authorization/lookup key).
- **Lifecycle → Deletion** and/or **Important Behaviors:** note that
  soft-deleted events (`deleted_at IS NOT NULL`) **keep reserving their slug**
  (the row remains; `(workspace_id, slug)` stays occupied); slug-based lookup
  excludes soft-deleted rows; a slug is freed only by hard delete.
- **Security Rules:** note the slug is a public identifier, never an
  authorization input; slug-based lookup is always workspace-scoped and
  enforces `event.view`.

### `docs/ai/CONVENTIONS.md` amendments

- Add an **Event slug** note (near Display IDs / alongside the workspace-slug
  precedent): lowercase; letters/digits/hyphens; collapse/trim; ≤ 60 chars;
  reserved set incl. `new`; deterministic `-N` collision suffix; unique per
  `(workspace_id, slug)` (not global, unlike workspace slugs); generated on
  create, changed only on explicit request.

## Non-scope

- Any code, schema, migration, or test changes (later tasks).
- Expanding `0024` beyond its current boundary (no new behavior, fields, keys,
  activity types, or UI surfaces).
- Editing other specs (`0025`–`0028`); only forward-references if a one-line
  pointer already fits an existing Open Questions/notes section.

## Implementation Notes

- Keep edits surgical; preserve existing heading structure in both domain docs.
- Cross-link: the `events.md` slug note should cite the workspace-slug precedent
  (`apps/api/src/modules/workspaces/workspace/slug.ts`) and the per-event
  guestlist-slug precedent in `docs/domains/guestlists.md`.
- Do not renumber or restructure the spec; only adjust the specific sentences
  listed above.

## Likely Files / Modules

- `docs/specs/0024-event-dashboard-shell-and-routing.md` (clarifications,
  status)
- `docs/domains/events.md` (Event Record + soft-delete reservation + security)
- `docs/ai/CONVENTIONS.md` (Event slug convention)

## Acceptance Criteria

- The spec's `eventBySlug` permission step describes a non-throwing check
  returning `null`; the repo method is named `findNonDeletedByWorkspaceAndSlug`;
  the migration split (A = nullable + unique index; B = `NOT NULL`) is explicit;
  the `events/new` preservation and empty-normalized rule are stated; the three
  Open Questions are resolved.
- `docs/domains/events.md` documents `slug` on the Event Record and the
  soft-delete slug-reservation behavior.
- `docs/ai/CONVENTIONS.md` documents the event-slug convention.
- Spec status is `draft` or `ready-for-review` (not `approved`).
- No code/schema/test files changed.

## Test Expectations

- None (documentation only). Verified by review against this checklist.

## Permission / Security Notes

- Reaffirm in `events.md` Security Rules: slug is public, never authorization;
  every slug lookup is workspace-scoped and enforces `event.view`;
  missing/forbidden/soft-deleted are indistinguishable.

## Activity Logging Notes

- No new activity types. Document only that an explicit slug change (via `0025`)
  records old/new slug in existing `event.updated` metadata, acceptable because
  slugs are public.

## Handoff Notes

- Tasks 02–13 reference these decisions by name (non-throwing permission check,
  `findNonDeletedByWorkspaceAndSlug`, Migration A vs B split, `events/new`
  preservation, empty-normalized rule). Land this first so terminology is
  consistent across PRs.
