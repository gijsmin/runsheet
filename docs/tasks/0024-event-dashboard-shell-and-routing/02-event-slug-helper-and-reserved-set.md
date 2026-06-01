# 02. Event slug helper, reserved set, and input schema

## Spec Section

[0024 §API or Handler Changes](../../specs/0024-event-dashboard-shell-and-routing.md)
(slug helper), §Validation Rules.

## Goal

Add the pure, dependency-free slug primitives for events — a reserved set
(incl. `new`), a normalization/candidate helper mirroring the workspace-slug
helper, and a Zod schema for the optional explicit `slug` input — with unit
tests. No DB, no resolver wiring.

## Context

The workspace pattern is the template:

- `apps/api/src/modules/workspaces/workspace/slug.ts` exports
  `toSlugBase = toWorkspaceSlugBase`, `workspaceSlugForAttempt(base, attempt)`
  (`-2`, `-3`, … capped at 60), and `workspaceSlugCandidates(value, maxAttempts)`
  (skips reserved).
- `packages/validation/src/reserved-slugs.ts` exports
  `RESERVED_WORKSPACE_SLUGS` + `isReservedWorkspaceSlug`.
- `toWorkspaceSlugBase` (`packages/validation/src/index.ts:294`) NFD-normalizes,
  strips diacritics, lowercases, replaces non-`[a-z0-9]` runs with `-`, trims
  hyphens, and **returns a fallback constant when the result is empty**
  (`index.ts:302`), else slices to the 60-char cap.

Events mirror this but are unique **per workspace**, and reserve `new` so the
create route stays unambiguous.

## Dependencies

- Task 01 (decisions: reserved set includes `new`; empty-normalized rule).

## Scope

### `@runsheet/validation` (`packages/validation/src/reserved-slugs.ts`)

- Add `RESERVED_EVENT_SLUGS: readonly string[]` — a **minimal** set that must
  include `new`. Include only segments that would create real routing ambiguity
  (at minimum `new`); do not over-reserve.
- Add `isReservedEventSlug(value: string): boolean` mirroring
  `isReservedWorkspaceSlug` (trim + lowercase + set membership).

### `@runsheet/validation` — explicit slug input schema

- Add `eventSlugSchema` mirroring the existing `workspaceSlugSchema` (same
  format regex / length bounds) for the optional explicit `slug` field used by
  `CreateEventInput` / `UpdateEventInput` in Task 04. This guarantees a
  malformed or empty-normalized explicit slug is rejected as `INVALID_INPUT` at
  the schema boundary (the resolver then only handles reserved + collision).

### API slug helper (`apps/api/src/modules/events/event/slug.ts`)

- `toSlugBase = toWorkspaceSlugBase` (reuse — inherits the empty→fallback
  behavior).
- `eventSlugForAttempt(base, attempt)` — attempt 0 → base; later attempts append
  `-${attempt + 1}` while keeping total ≤ 60 (mirror
  `workspaceSlugForAttempt`).
- `eventSlugCandidates(value, maxAttempts)` — derive candidates from
  `toSlugBase(value)`, skipping `isReservedEventSlug`.

## Non-scope

- The events table column / migration (Task 03).
- Repository methods (Task 03) and resolver wiring (Tasks 04, 07).
- Any GraphQL SDL changes (Task 04 adds the `slug` input to SDL).

## Implementation Notes

- Keep `MAX_SLUG_LENGTH = 60` consistent with the workspace helper.
- Reusing `toWorkspaceSlugBase` directly is the intended "mirror exactly"
  outcome; the empty-normalized fallback is inherited, so an emoji-only event
  name yields the fallback base, then `fallback`, `fallback-2`, … per workspace.
- The reserved check operates on candidates, so a generated slug that happens to
  equal a reserved value (e.g. `new`) is skipped to the next `-N` attempt rather
  than failing.

## Likely Files / Modules

- `packages/validation/src/reserved-slugs.ts` (`RESERVED_EVENT_SLUGS`,
  `isReservedEventSlug`)
- `packages/validation/src/index.ts` (`eventSlugSchema`; export)
- `apps/api/src/modules/events/event/slug.ts` (new)
- `apps/api/src/modules/events/event/slug.test.ts` (new, co-located)

## Acceptance Criteria

- `isReservedEventSlug("new")` is `true`; `eventSlugCandidates` never yields a
  reserved candidate.
- `eventSlugForAttempt` caps at 60 chars including the `-N` suffix.
- `toSlugBase("Café Crew!!")` → `cafe-crew`; an all-non-alphanumeric input →
  the shared fallback base (not empty).
- `eventSlugSchema` rejects empty/invalid explicit slugs (format/length) so they
  surface as `INVALID_INPUT`, not `SLUG_TAKEN`/`SLUG_RESERVED`.
- All new exports are pure (no DB/network imports).

## Test Expectations

- `apps/api/src/modules/events/event/slug.test.ts` (Vitest unit) covers:
  normalization (diacritics/case/separators/trim), `-N` suffixing, 60-char cap,
  reserved skip, `new` reserved, and **empty-normalized input** for the
  generated path (→ fallback base). Explicit empty/invalid input is covered by
  the `eventSlugSchema` assertion (rejected) here or in Task 04 integration
  tests.

## Permission / Security Notes

- The slug is a public identifier only; nothing here performs authorization.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 03 adds the column/index + repo methods. Task 04 wires
  `eventSlugSchema` into
  `CreateEventInput`/`UpdateEventInput` and `eventSlugCandidates` into
  `createEvent`.
