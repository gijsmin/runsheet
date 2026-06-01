# Dashboard Shell and Workspace Navigation

## Status

shipped

The originally specified 0002 surface is implemented in `main`. Workspace
onboarding, the authenticated shell, the `/:workspaceSlug` boundary, the events
index, and the workspace switcher all live in the dashboard. The shell has
since been refactored from the original `DashboardLayout` + `RouteChrome`
pattern to a slot-based `RouteShell` resolver (`apps/dashboard/src/components/shell/route-shell/`,
commit `015f5ef`); both forms describe the same shell concept. New work that
references "RouteChrome" should treat that as legacy naming for "RouteShell".

This document is retained for historical context and for cross-referencing by
later workspace specs. Use the current codebase as source of truth when this
document conflicts with implementation. Tasks 06-10 in the companion task
directory describe the original implementation slice; subsequent commits
(see git log) have moved the shell forward without reopening this spec.

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Evidence: authenticated routes under
  [apps/dashboard/src/routes/_app/](../../apps/dashboard/src/routes/_app)
  including the `$workspaceSlug` boundary, workspaces index/new pages,
  and events index; slot-based shell at
  `apps/dashboard/src/components/shell/route-shell/`; GraphQL docs at
  `apps/dashboard/src/graphql/queries/workspace-by-slug.ts` and
  `events.ts`; route shell + auth guard tests at
  `apps/dashboard/src/components/shell/route-shell.test.ts`,
  `apps/dashboard/src/lib/auth-route-guards.test.ts`, and
  `index-redirect.test.ts`.
- Remaining gaps: event detail route remains a lightweight placeholder
  (intended; the spec calls out tasks 06–10 as the original slice).

## Source Of Truth

Use code as the source of truth for implemented behavior:

- API schema: `apps/api/schema/*.schema.graphql`
- API modules: `apps/api/src/modules/{auth,workspaces,events,invitations}/`
- API repositories: `apps/api/src/db/repositories/`
- Dashboard router: `apps/dashboard/src/routes/`
- Dashboard GraphQL documents: `apps/dashboard/src/graphql/`
- Dashboard modules: `apps/dashboard/src/modules/`
- Dashboard shell/layout files: `apps/dashboard/src/components/layout/`
- Shared UI: `packages/ui/`
- i18n keys: `packages/i18n/src/locales/`
- Repo conventions: `AGENTS.md`

Use product/domain docs as intent where behavior is not implemented yet:

- `docs/product/mvp.md`
- `docs/product/core-flows.md`
- `docs/product/glossary.md`
- `docs/domains/workspaces.md`
- `docs/domains/users-roles-and-permissions.md`
- `docs/domains/events.md`
- `docs/i18n.md`

## Design References

Use the design files as implementation guidance for UI shape, spacing,
hierarchy, and states. Use current code as source of truth for route paths,
GraphQL fields, imports, and module boundaries.

- Workspace create: `docs/designs/auth/create-organization.png`.
  Translate "organization" to "workspace" in copy.
- Workspace picker: `docs/designs/auth/choose-workspace.png` and
  `docs/designs/auth/choose-workspace.mobile.png`.
- Workspace shell and events index: `docs/designs/events/event-list.png`.
- Events states:
  - `docs/designs/events/event-list.loading.png`
  - `docs/designs/events/event-list.empty.png`
  - `docs/designs/events/event-list.no-results.png`
- Design system: `docs/designs/design-system.md` and `packages/ui/CLAUDE.md`.

Do not copy stale design assumptions blindly. For example, event images, file
backed workspace logos, file backed user avatars, and attendee counts are not
currently available in the implemented schema. Use fallbacks or omit those
pieces until their backing product/API work exists.

## Current Implementation Baseline

### Implemented

- Email/password login and registration are implemented in the API and
  dashboard.
- HttpOnly cookie auth, refresh, logout, and the dashboard urql
  `authExchange` are implemented.
- `AppBootstrapQuery` is implemented and fetches `me` plus `myWorkspaces`.
- Invitation preview and invitation acceptance are implemented in the API and
  dashboard.
- The API exposes workspace queries/mutations, role data, permissions,
  invitations, events, event dates, and event memberships.
- The dashboard has a TanStack Router route tree with auth and authenticated
  route groups.
- `@runsheet/ui` provides the primitive component set for the shell and pages.
- `@runsheet/i18n` provides typed English locale keys.
- `@runsheet/validation` provides shared validation schemas.

### Partially Implemented

- `apps/dashboard/src/components/layout/dashboard-layout.tsx` is only a
  placeholder.
- `apps/dashboard/src/routes/_app/route.tsx` protects authenticated routes but
  does not provide the finished shell experience.
- `apps/dashboard/src/routes/_app/$workspaceSlug/route.tsx` is only an
  `<Outlet />`; it does not load the workspace, enforce the workspace boundary,
  or expose workspace context to children.
- `apps/dashboard/src/routes/_app/workspaces.index.tsx` and
  `apps/dashboard/src/routes/_app/workspaces.new.tsx` are route placeholders.
- `apps/dashboard/src/routes/_app/$workspaceSlug/index.tsx`,
  `events/index.tsx`, `events/$eventId.tsx`, `members.tsx`, and `settings.tsx`
  are placeholders.
- Dashboard GraphQL documents and hooks currently cover auth, invitation
  acceptance, and bootstrap only; workspace create, workspace-by-slug, and
  events list documents/hooks still need to be added.
- i18n keys exist for auth/invitations/common/errors, but not for the new
  shell, workspace onboarding/list/create, or events index surfaces.
- The API events connection exposes enough data for a basic event list, but the
  current `Event` type does not expose nested event dates. A design-accurate
  Date column requires adding `Event.dates: [EventDate!]!` backed by the
  existing event-date loader, or explicitly omitting the Date column for MVP.

### Not Implemented (at the time this spec was written — see "Status" above)

The bullets below describe the gap that 0002 set out to close. They are
preserved for historical context. All of these surfaces have since shipped,
either inside the 0002 slice or in the dependent specs that followed
(0005 settings, 0006 members, 0007 roles). Use the current codebase as the
source of truth, not this list.

- Workspace list/select page.
- Workspace create page.
- First-workspace onboarding after registration when the viewer has no
  workspaces.
- Workspace switcher.
- Workspace-aware sidebar/topbar/user menu shell.
- Workspace route boundary that handles missing/inaccessible slugs.
- Events index UI backed by the existing `events` query.
- Placeholder pages that are useful enough for event detail, members, and
  settings.
- Dashboard tests or route helper tests for the new workspace shell behavior.

## Goals

- Implement workspace onboarding and list/select flows using the existing
  `AppBootstrapQuery` membership data.
- Implement workspace creation using the existing `createWorkspace` mutation.
- After selecting or creating a workspace, persist the last workspace slug and
  navigate to `/:workspaceSlug/events`.
- Implement a durable authenticated shell with workspace switcher, primary
  navigation, user menu, responsive behavior, loading states, and empty states.
- Implement a workspace route boundary at `/:workspaceSlug` using
  `workspaceBySlug`.
- Treat missing workspace and inaccessible workspace as the same not-found
  state in the dashboard.
- Implement the events index at `/:workspaceSlug/events` using the existing
  `events(workspaceSlug:, filter:, sort:, first:, after:)` query.
- Keep route/page copy, empty states, and error states in `@runsheet/i18n`.
- Follow current dashboard conventions: TanStack Router, urql, gql.tada,
  feature hooks under `src/modules/<domain>/api/`, and UI primitives from
  `@runsheet/ui`.

## Non-Goals

- New backend tables, migrations, or permission model changes. Small GraphQL
  read fields backed by existing tables, such as `Event.dates`, are allowed
  when needed to finish the dashboard UI cleanly.
- Full members management UI.
- Full workspace settings UI.
- Event create/edit flows.
- Production password reset.
- OAuth.
- Billing, analytics, templates, reports, attendees, guestlists, orders, items,
  partners, or check-in.
- File upload, image upload, logos, avatars, thumbnails, or media management.
  Those belong to `docs/specs/0004-files-and-media.md`.
- Dark-mode redesign.
- Runtime locale switching or multi-language support.
- TanStack Query, SSR, TanStack Start, or replacing urql.

## Architecture Decisions

### Routing

The current route tree should remain canonical:

```text
apps/dashboard/src/routes/
  __root.tsx
  index.tsx
  _auth/
    route.tsx
    login.tsx
    register.tsx
    forgot-password.tsx
    reset-password.tsx
    invite.$token.tsx
  _app/
    route.tsx
    workspaces.index.tsx
    workspaces.new.tsx
    $workspaceSlug/
      route.tsx
      index.tsx
      events/
        index.tsx
        $eventId.tsx
      members.tsx
      settings.tsx
```

Route behavior:

- `/` uses `AppBootstrapQuery` and redirects authenticated users.
- Authenticated users with no active workspaces go to `/workspaces/new`.
- Authenticated users with one active workspace go to the last-used workspace
  when valid, otherwise to that workspace's `/:workspaceSlug/events`.
- Authenticated users with multiple active workspaces go to the last-used
  workspace when valid, otherwise `/workspaces`.
- `/workspaces` lists active workspace memberships from `AppBootstrapQuery`.
- `/workspaces/new` creates a workspace and navigates to
  `/:workspaceSlug/events`.
- `/:workspaceSlug` should redirect to `/:workspaceSlug/events` unless a
  later product decision gives the workspace root its own dashboard.
- `/:workspaceSlug/events` lists events for that workspace.
- `/:workspaceSlug/events/:eventId`, `/:workspaceSlug/members`, and
  `/:workspaceSlug/settings` may remain lightweight placeholders, but they must
  use the shell and workspace boundary.

Do not introduce an `_onboarding` route group. The current pathless
authenticated group is `_app`, and workspace onboarding routes already live
there.

### Authenticated Shell

`DashboardLayout` should become the workspace-scoped dashboard shell, rendered
only after `/:workspaceSlug` resolves to a workspace. `_app` remains the
authenticated route group and should not force `/workspaces` or
`/workspaces/new` through workspace chrome.

The shell should own:

- desktop sidebar
- responsive mobile sheet/sidebar
- workspace switcher
- primary nav for Events, Members, and Settings
- user menu with logout
- main landmark and content slot
- route loading and empty shell states

The shell must not fetch raw GraphQL documents directly. It should consume
dashboard module hooks and route context.

### Workspace Boundary

`apps/dashboard/src/routes/_app/$workspaceSlug/route.tsx` should:

- read `workspaceSlug` from the route params
- call a module hook backed by `workspaceBySlug`
- show a loading state while the workspace is being fetched
- show the same not-found state for missing and inaccessible workspaces
- write the slug to the last-workspace helper only after a non-null workspace
  loads
- provide the workspace to child routes through route context or a small
  dashboard module context

The slug is a routing convenience only. Authorization stays on the backend.

### Workspace Onboarding And List

`/workspaces` should use `AppBootstrapQuery` data instead of adding a separate
dashboard query unless a concrete UX need appears. It should support:

- active workspace list
- empty state that links to `/workspaces/new`
- create-workspace action
- selection that persists the last workspace slug and navigates to
  `/:workspaceSlug/events`

`/workspaces/new` should:

- validate name and optional slug using `@runsheet/validation`
- call `createWorkspace`
- map known backend errors such as reserved or duplicate slugs to field or form
  messages
- refetch the bootstrap query after creation
- navigate to `/:workspaceSlug/events`

### Events Index

`/:workspaceSlug/events` should use the existing API query:

```graphql
events(
  workspaceSlug: String!
  filter: EventFilterInput
  sort: EventSortInput
  first: Int
  after: String
): EventConnection!
```

MVP behavior:

- fetch the first page with a practical limit such as `first: 100`
- support search by URL search param when the existing API filter supports it
- support status or schedule-state tabs only when they map cleanly to existing
  API filters
- show status and schedule state from the existing `Event` fields
- show date summary only if `Event.dates` is added as a small GraphQL read
  field backed by existing event-date data
- omit attendee counts until the attendee domain exposes real counts
- use a non-image placeholder for event images until 0004 adds file/media
  support
- avoid adding an event create/edit route in this spec

### Permissions

The dashboard may hide unavailable actions using `permissions`, but the
backend remains authoritative.

Minimum UI permission handling:

- workspace pages require a non-null `workspaceBySlug` result
- workspace create remains available to authenticated users
- members/settings links may be visible as placeholders, but mutating controls
  should not appear until their flows exist
- event create/edit/delete controls are out of scope for this spec

### i18n

All user-facing copy added by this spec should go through `@runsheet/i18n`.
Add keys for at least:

- `shell.*`
- `workspaces.*`
- `events.*`
- `navigation.*` if not already present
- `errors.workspaceNotFound`
- route empty/loading states

Do not introduce runtime locale switching or a new i18n library.

### UI Conventions

- Use `@runsheet/ui` primitives and the design-system guidance in
  `packages/ui/CLAUDE.md`.
- Prefer dense, operational dashboard layouts over marketing-style pages.
- Do not build the workspace list/create flow as a landing page.
- Avoid nested cards and oversized hero treatments.
- Keep button labels and table/list content responsive; do not rely on
  viewport-width font scaling.
- Use accessible labels for icon-only controls and workspace switcher actions.

### GraphQL And Data Fetching

Add handwritten gql.tada documents under `apps/dashboard/src/graphql/`.
Components should not import GraphQL documents directly. Follow the current
pattern:

- documents in `src/graphql/{fragments,queries,mutations}/`
- hooks in `src/modules/<domain>/api/use-<thing>.ts`
- components/routes import hooks, not raw GraphQL documents
- run `pnpm codegen` after API schema or dashboard operation changes

Likely documents:

- `src/graphql/queries/workspace-by-slug.ts`
- `src/graphql/mutations/create-workspace.ts`
- `src/graphql/queries/events.ts`
- optional fragments for workspace and event list items

## Validation And Error Handling

- Client-side workspace create validation should reuse
  `@runsheet/validation`.
- Backend errors should be mapped to specific, localized UI messages when the
  code is known.
- Unknown GraphQL failures should use a generic localized error message.
- The dashboard must not log GraphQL variables, auth cookies, invitation tokens,
  or file/storage URLs.

## Testing Requirements

Minimum checks for the remaining 0002 work:

- `pnpm codegen` after dashboard operation changes.
- `pnpm --filter @runsheet/dashboard typecheck`.
- `pnpm --filter @runsheet/dashboard test`.
- `pnpm check`.

Add focused tests for pure route/helper logic where possible:

- choosing the default workspace route from bootstrap memberships and
  last-workspace slug
- mapping known create-workspace errors to UI messages
- building events query filters/sort from route search params
- active navigation state for workspace routes

Do not add brittle tests that only assert implementation details of urql,
TanStack Router internals, or `@runsheet/ui` primitives.

## Acceptance Criteria

- A new authenticated user with no workspaces can create their first workspace
  from `/workspaces/new` and lands on `/:workspaceSlug/events`.
- An authenticated user with workspaces can open `/workspaces`, choose a
  workspace, and land on `/:workspaceSlug/events`.
- The dashboard remembers the last valid workspace slug for future root
  redirects.
- `/:workspaceSlug` routes load through a workspace boundary and render a
  single not-found state for missing or inaccessible workspaces.
- The authenticated shell shows workspace-aware navigation and a logout path.
- The events index renders real event data from the existing API, with useful
  empty/loading/error states.
- Placeholder event detail, members, and settings routes are reachable through
  the shell and make their unfinished state clear.
- New user-facing copy is represented in `@runsheet/i18n`.
- Dashboard GraphQL documents typecheck with gql.tada.
- The checks listed in Testing Requirements pass.

## Task Set

Use the task directory as a single active set. Tasks 01-05 are mostly
implemented; tasks 06-10 are the remaining implementation path after the
refactor:

- `06-workspace-onboarding-and-creation.md`
- `07-authenticated-shell-and-workspace-route-boundary.md`
- `08-events-index-and-placeholder-pages.md`
- `09-i18n-accessibility-and-polish.md`
- `10-tests-and-hardening.md`

Before implementing any task, compare it against the current code and this spec.
If the task still points at a removed route, old component name, or
already-implemented helper, update the task text first and continue from the
current code pattern.
