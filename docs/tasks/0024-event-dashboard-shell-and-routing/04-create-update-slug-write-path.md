# 04. Create/update slug write path + `slug` input SDL

## Spec Section

[0024 §API or Handler Changes](../../specs/0024-event-dashboard-shell-and-routing.md)
(Create/update slug semantics), §Validation Rules.

## Goal

Make slug generation/validation **server-owned** inside the existing
`createEvent` / `updateEvent` resolvers, and add the optional `slug` input to
SDL. New rows always get a slug — this ships with Migration A so the column is
never inconsistent before Migration B.

## Context

`apps/api/src/modules/events/mutations/create-event.ts` already wraps work in
`ctx.db.transaction(async ({ repos }) => …)` and calls `repos.events.create`.
`update-event.ts` checks `requireEventPermission(ctx, { workspaceId, eventId,
requiredKey: "event.update" })` then calls `repos.events.updateFields`. The
workspace mutation is the exact template:

- `create-workspace.ts`: `insertWithSuppliedSlug` (explicit slug; maps
  `isUniqueViolation` → `throwApiError("SLUG_TAKEN", …)`, no retry) and
  `insertWithDerivedSlug` (iterates `workspaceSlugCandidates` calling
  `createIfSlugAvailable`, `throw new ApiError("CONFLICT", …)` after
  `MAX_SLUG_ATTEMPTS = 5`); a pre-check `isReservedWorkspaceSlug` →
  `throwApiError("SLUG_RESERVED", …)`.

The optional explicit `slug` is **not exposed as a `Event.slug` output field
here** — that non-null output ships in Task 07 after the generated `NOT NULL`
migration. Task 04 only adds the `slug` *input*.

## Dependencies

- Task 02 (`eventSlugCandidates`, `isReservedEventSlug`, `eventSlugSchema`).
- Task 03 (`createIfSlugAvailable`, existence check, unique index for
  `ON CONFLICT` / unique-violation mapping).

## Scope

### SDL + codegen

- Add optional `slug: String` to `CreateEventInput` and `UpdateEventInput` in
  `apps/api/schema/event.schema.graphql`.
- Wire `eventSlugSchema` into `createEventInputSchema` / `updateEventInputSchema`
  (`@runsheet/validation`) as the optional `slug` field so malformed/empty
  explicit slugs are `INVALID_INPUT` at the boundary.
- Run `pnpm codegen`; commit regenerated artifacts (do not hand-edit generated
  files).

### `createEvent` (`mutations/create-event.ts`)

Inside the existing transaction, with `MAX_SLUG_ATTEMPTS = 5`:

- **Omitted `slug`** → derive from `input.name`: iterate `eventSlugCandidates`,
  call `repos.events.createIfSlugAvailable({ …, slug: candidate })`, take the
  first non-null result; if all attempts collide →
  `throw new ApiError("CONFLICT", "Could not allocate event slug")`.
- **Explicit `slug`** → if `isReservedEventSlug(slug)` →
  `throwApiError("SLUG_RESERVED", …, { path: ["slug"] })`; else insert and map
  `isUniqueViolation` → `throwApiError("SLUG_TAKEN", …, { path: ["slug"] })`
  (no retry).

### `updateEvent` (`mutations/update-event.ts`)

- A **name-only** change does **not** change the slug.
- The slug changes **only** when `input.slug` is explicitly provided:
  - Normalize/validate (schema already enforces format).
  - **Same-slug no-op:** if the normalized slug equals the event's current slug,
    do nothing (no error, no write).
  - `isReservedEventSlug` → `SLUG_RESERVED`.
  - Collision check **excludes the current event id** (an event never collides
    with itself) but treats another workspace event's slug as taken **even if
    that other event is soft-deleted** (the unique index covers all rows). Map a
    unique violation to `SLUG_TAKEN`, or pre-check with the
    `existsByWorkspaceAndSlug({ …, excludeEventId })` from Task 03.

Mutations continue to take and operate on the event **UUID**; the slug is never
an authorization or lookup key here.

## Non-scope

- `Event.slug` **output** field, `eventBySlug`, mapper changes (Task 07).
- Any create/update **UI** (0025/0028). This is backend only.
- Backfilling existing rows. Task 05 is dropped for the current greenfield
  implementation.

## Implementation Notes

- Mirror `create-workspace.ts` structure closely (helper functions
  `insertWithSuppliedSlug` / `insertWithDerivedSlug` analogues local to
  `create-event.ts`).
- Generated slugs that collide with a reserved value are skipped by
  `eventSlugCandidates` (already handled in Task 02), so the derived path never
  fails on reserved.
- Use `isUniqueViolation` / `mapPostgresError` from
  `apps/api/src/core/db/errors.ts` for the explicit-slug insert/update path.

## Likely Files / Modules

- `apps/api/schema/event.schema.graphql`
- `packages/validation/src/index.ts` (`createEventInputSchema` /
  `updateEventInputSchema` gain optional `slug`)
- `apps/api/src/modules/events/mutations/create-event.ts`
- `apps/api/src/modules/events/mutations/update-event.ts`
- `apps/api/generated/*` (regenerated)
- Integration test file (new or extend
  `apps/api/src/modules/events/resolvers.integration.test.ts`)

## Acceptance Criteria

- `createEvent` with no `slug` always persists a unique, non-reserved slug;
  duplicate names in a workspace yield `name`, `name-2`, …; exhaustion →
  `CONFLICT`.
- `createEvent` with an explicit reserved slug → `SLUG_RESERVED`; with an
  explicit colliding slug → `SLUG_TAKEN`.
- `updateEvent` with only `name` keeps the existing slug.
- `updateEvent` with an explicit `slug` equal to the current slug is a no-op
  (no `SLUG_TAKEN`).
- `updateEvent` with an explicit colliding slug → `SLUG_TAKEN`, including when
  the colliding event is soft-deleted; an event never collides with itself.
- Malformed/empty explicit slug → `INVALID_INPUT` (schema), not a slug-specific
  error.

## Test Expectations

- Integration (`*.integration.test.ts`): all acceptance bullets above. Because
  `Event.slug` output is not exposed until Task 07, assert persisted slugs via
  the repository (`findById` / `findNonDeletedByWorkspaceAndSlug`). Include the
  explicit-same-slug no-op, self-exclusion, and soft-deleted-collision cases.

## Permission / Security Notes

- `createEvent` / `updateEvent` keep their existing permission checks
  (`event.create` workspace-scoped; `event.update` event-scoped via
  `requireEventPermission`). The slug is public; never logged as a sensitive
  value, never used for authorization.

## Activity Logging Notes

- Covered by existing `event.created` / `event.updated`. An explicit slug change
  may include old/new slug in `event.updated` metadata (public). No new activity
  types.

## Handoff Notes

- New rows now always have a slug. Task 06 flips the column to `NOT NULL` in the
  current greenfield sequence. Task 07 exposes `Event.slug` and reuses these
  semantics for the `0025` settings UI later.
