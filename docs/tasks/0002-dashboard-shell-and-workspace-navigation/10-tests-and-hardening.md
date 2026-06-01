# 10. Tests and hardening

## Status

active after tasks 06-09

## Goal

Close 0002 with focused tests, generated GraphQL artifact updates, and a manual
QA pass for the remaining workspace and dashboard surfaces.

## Testing strategy

Dashboard tests stay focused on pure helpers and low-cost behavior that can be
verified without a browser harness:

- root redirect target selection
- workspace selection/sorting helpers
- create-workspace error mapping
- permission helper behavior
- route/search-param parsing
- events filter/sort input building
- date formatting helpers, if added

Do not add React Testing Library, MSW, urql Provider tests, or browser
integration tests unless the repo already adopts them in a separate decision.
Behavior that depends on rendering, routing, or GraphQL transport should be
covered by typecheck, gql.tada checks, API tests, and manual QA.

## Required command checks

Run the relevant subset during implementation, and the full set before marking
0002 complete:

- `pnpm codegen`
- `pnpm --filter @runsheet/api test`
- `pnpm --filter @runsheet/dashboard typecheck`
- `pnpm --filter @runsheet/dashboard test`
- `pnpm check`

If task 08 adds a backend GraphQL field such as `Event.dates`, include the
API test and codegen steps in that PR.

## Manual QA checklist

- Unauthenticated `/` redirects to `/login`.
- Authenticated user with no workspaces reaches `/workspaces/new`.
- Workspace creation succeeds and redirects to `/:workspaceSlug/events`.
- Create-workspace duplicate/reserved slug errors render field messages.
- Authenticated user with workspaces can open `/workspaces` and select one.
- Last-workspace slug is honored when valid and ignored when stale.
- `/:workspaceSlug` renders the shell after successful workspace lookup.
- Missing and inaccessible workspace slugs render the same not-found state.
- Shell workspace switcher changes workspace.
- Shell logout returns to `/login` and clears the last-workspace slug.
- Events index renders loading, empty, no-results, error, and loaded states.
- Event rows navigate to the event-detail placeholder.
- Members, settings, and catch-all placeholder routes render inside the shell.
- Mobile shell navigation works.

## Acceptance criteria

- Generated GraphQL artifacts are updated after operation or schema changes.
- Focused helper tests exist for non-trivial extracted helpers.
- API tests exist for any API behavior added to finish 0002.
- Required command checks pass.
- Manual QA checklist is complete.
- Remaining 0002 docs match the implementation that landed.
