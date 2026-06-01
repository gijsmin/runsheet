# 12. Dashboard logic tests + manual QA

## Spec Section

[0024 §Test Plan](../../specs/0024-event-dashboard-shell-and-routing.md)
(Dashboard logic-only; Manual).

## Goal

Add focused Vitest `*.test.ts` for the pure dashboard helpers introduced by the
routing work, and run the manual QA matrix that validates behavior the dashboard
test convention does not cover.

## Context

`apps/dashboard/CLAUDE.md` is explicit: dashboard tests are **Vitest-only unit
tests for simple pure frontend helpers**, co-located as `*.test.ts`. **No**
`*.test.tsx`, component tests, JSX/render assertions, jsdom, React Testing
Library, route integration tests, or MSW. So behavioral coverage of routing/
shell is via manual QA, not render tests.

## Dependencies

- Tasks 09 (`event-slug-route.ts` transport-error helper), 10 (shell), 11 (nav
  + placeholders).

## Scope

### Unit tests (`*.test.ts`)

- `apps/dashboard/src/modules/events/lib/event-slug-route.test.ts`:
  - `isTransportAppError` — true for network/unknown errors; false for
    access/existence errors so slug lookup remains not-found-safe.
- If Task 11 extracted nav-gating helpers into `lib/permissions.ts`
  (`canManageEventSettings`, `canViewEventActivity`), add `*.test.ts` asserting
  gating against representative permission-key arrays.
- If Task 10 extracted a pure shell-data/`isArchived` helper, test it.

### Manual QA checklist (record results in the PR)

- Opening an event from the list lands on `/$workspaceSlug/events/:slug`.
- An old `/$workspaceSlug/events/:uuid` URL renders the same not-found-safe
  state as a missing slug.
- A missing slug → not-found-safe.
- A forbidden event (viewer lacks `event.view`) → the **same** not-found-safe
  state as missing.
- A soft-deleted event → the same not-found-safe state.
- An archived event shows the read-only banner.
- Child placeholders render for each nav section; nav gating matches the
  viewer's permissions.
- `events/new` still opens the create placeholder (no redirect/fallback).
- Mobile nav toggles correctly.
- No console errors/warnings.

## Non-scope

- Render/component/route-integration tests (forbidden by convention).
- Backend tests (Tasks 04/05/07 own those).

## Implementation Notes

- Keep helpers pure and import-light so they are trivially unit-testable without
  a router or React.
- The manual QA matrix mirrors the spec's §Test Plan "Manual" bullet — keep it in
  sync if the spec changes.

## Likely Files / Modules

- `apps/dashboard/src/modules/events/lib/event-slug-route.test.ts` (new)
- `apps/dashboard/src/lib/permissions.test.ts` (extend, if helpers added)
- (No new source files; tests cover helpers from Tasks 09–11.)

## Acceptance Criteria

- `isTransportAppError` and any extracted route/link/gating helper have passing
  `*.test.ts` covering the cases above.
- No `*.test.tsx`/jsdom/RTL/MSW added.
- The manual QA matrix is executed and its results recorded in the PR.

## Test Expectations

- `pnpm --filter @runsheet/dashboard test` (or the repo's dashboard test
  command) passes for the new `*.test.ts`.

## Permission / Security Notes

- QA explicitly verifies the not-found-safe invariants: missing / forbidden /
  soft-deleted / UUID-shaped segments are indistinguishable.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 13 runs the full verification sweep and confirms no `$eventId` drift
  remains.
