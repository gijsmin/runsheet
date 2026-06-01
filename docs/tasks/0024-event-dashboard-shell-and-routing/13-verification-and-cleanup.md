# 13. Verification and cleanup

## Spec Section

[0024 §Rollout/Migration Notes](../../specs/0024-event-dashboard-shell-and-routing.md),
§Security acceptance criteria, §Test Plan.

## Goal

Run the full verification sweep across both apps, confirm there is no generated
drift and no stale `$eventId` routing remains, and confirm the docs reflect the
slug/UUID split. This is the pre-merge gate for the spec.

## Dependencies

- Tasks 01–12 (all implementation tasks).

## Scope

### Commands (run from repo root unless noted)

- `pnpm codegen` then `pnpm codegen:check` — confirm GraphQL/gql.tada artifacts
  regenerate with **no drift** (API resolvers + dashboard documents).
- `pnpm typecheck` — whole monorepo.
- Targeted unit tests: the event slug helper (`event/slug.test.ts`) and the
  dashboard helpers (`event-slug-route.test.ts`, any gating helper tests).
- Targeted integration tests: `event-by-slug.integration.test.ts` and
  create/update slug tests.
- `pnpm test` and `pnpm test:integration` — full suites.
- `pnpm verify` if practical (the repo's aggregate gate).
- Confirm `pnpm db:generate` produces **no further migration drift** (schema ==
  migrations after Migrations A + B).

### Cleanup / drift checks

- Grep the dashboard for any remaining `$eventId` references
  (`rg "\$eventId" apps/dashboard/src`) — expect **none** (routes, links,
  params).
- Confirm `apps/dashboard/src/routeTree.gen.ts` was regenerated (not
  hand-edited) and includes the `$eventSlug` tree + static `events/new`.
- Confirm no event-insert path omits `slug` (seed/test factories included).
- Confirm `events/new` still resolves to the static create placeholder.

### Docs cross-check

- `docs/domains/events.md` documents the event `slug` and the soft-delete
  slug-reservation behavior (Task 01).
- `docs/ai/CONVENTIONS.md` documents the event-slug convention (Task 01).
- Dashboard URLs are described with `$eventSlug`; internal API calls/mutations
  use the canonical UUID. No doc claims slugs are used for authorization.

## Non-scope

- New behavior or fixes beyond making the above pass (file regressions back to
  the owning task).

## Implementation Notes

- No backfill script exists in the current implementation. Do not apply the
  `NOT NULL` migration to any environment containing legacy event rows unless
  slugs have first been assigned there.
- If `codegen:check` shows drift, regenerate and commit; never hand-edit
  generated files.

## Likely Files / Modules

- No source changes expected; this task records evidence (command output, QA
  results) and files any small regressions back to the owning task.

## Acceptance Criteria

- `pnpm codegen:check`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`
  all pass; `pnpm verify` passes if run.
- No generated drift (GraphQL artifacts, gql.tada, migrations,
  `routeTree.gen.ts`).
- `rg "\$eventId" apps/dashboard/src` returns nothing.
- Docs reflect `$eventSlug` for URLs and UUID for internal API calls.
- Manual QA matrix (Task 12) passed and recorded.

## Test Expectations

- This task **is** the test/verification gate; it runs the suites rather than
  adding new tests.

## Permission / Security Notes

- Re-confirm the security acceptance criteria end-to-end: slug is public/never
  authorization; every lookup workspace-scoped; `event.view` enforced;
  missing/forbidden/soft-deleted/UUID-shaped segments indistinguishable; no
  sensitive logging.

## Activity Logging Notes

- Confirm no new activity types were introduced; slug changes ride existing
  `event.updated` metadata only.

## Handoff Notes

- On green, the spec can be promoted past `draft` per the team's review process.
  0025/0026/0027/0028 build on the shell, the `events/new` placeholder, the
  `updateEvent` slug semantics, and the nav gating established here.
