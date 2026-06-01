# 07. Authenticated shell and workspace route boundary

## Status

active / not fully implemented

## Goal

Implement the workspace-scoped shell and make every `/:workspaceSlug/...` route
load through a single workspace boundary.

The authenticated `_app` route is already the auth gate. The workspace shell
should be entered only after a workspace slug resolves successfully.

## Current code baseline

Implemented already:

- `_app/route.tsx` calls `requireAuthenticatedRoute`.
- `_app/route.tsx` reads `appBootstrap` from route context.
- `DashboardLayout` exists at
  `apps/dashboard/src/components/layout/dashboard-layout.tsx`.
- `RouteNotFoundState`, `RoutePendingState`, and `RouteErrorState` exist.
- `useLogout` exists and clears the last-workspace slug.
- The API exposes `workspaceBySlug(slug:)`, `Workspace.role`, and
  `Workspace.permissions`.

Still missing:

- `DashboardLayout` is placeholder chrome.
- `_app/$workspaceSlug/route.tsx` is only an `<Outlet />`.
- The boundary does not fetch `workspaceBySlug`.
- The boundary does not write the last valid workspace slug.
- The boundary does not hide missing and inaccessible workspaces behind the
  same not-found state.
- There is no workspace switcher, sidebar, topbar, user menu, or workspace
  route context.

## Design guidance

Use `docs/designs/events/event-list.png` for the shell shape:

- workspace switcher at the top of the sidebar
- Events, Members, and Settings navigation
- optional Recent events section when event list data is available
- user menu in the sidebar footer
- compact topbar with breadcrumb and mobile sidebar trigger

Use `packages/ui/CLAUDE.md` and `docs/designs/design-system.md` for component
and token guidance. Prefer `@runsheet/ui` sidebar, dropdown-menu, sheet,
button, skeleton, tooltip, and avatar primitives over custom controls.

### Shell design contract

- Sidebar:
  - workspace switcher in the header
  - primary nav with Events
  - optional Recent events group when event data is available
  - Workspace group with Members and Settings
  - user identity/menu in the footer
- Topbar:
  - compact height matching the events design
  - mobile sidebar trigger
  - breadcrumb for workspace and current section
  - icon-only placeholder actions only when they have accessible labels
- Main area:
  - one `<main>` for route content
  - no nested page cards around the whole route
  - loading/error/not-found states preserve shell structure when possible
- Responsive behavior:
  - desktop sidebar remains visible
  - mobile sidebar uses the existing sheet/sidebar primitive behavior
  - workspace switcher and user menu remain keyboard accessible

## Architecture decisions

- Keep `_app` as the authenticated route group.
- Do not make `/workspaces` or `/workspaces/new` depend on a workspace shell.
- Move workspace-shell rendering into `_app/$workspaceSlug/route.tsx`, or make
  `DashboardLayout` accept an active workspace and render shell chrome only
  from that boundary.
- Child workspace routes should receive the resolved workspace through route
  context or a narrow React context owned by the workspaces module.
- The slug is a routing convenience only. Authorization remains backend-owned.
- Missing workspace and inaccessible workspace must render the same not-found
  state.
- Do not add disabled Templates, Reports, Files, Billing, or other future nav
  items.

## Implementation notes

- Add `apps/dashboard/src/graphql/queries/workspace-by-slug.ts`.
- Add `apps/dashboard/src/modules/workspaces/api/use-workspace-by-slug.ts`.
- The query should request only fields needed by the shell and child routes:
  `id`, `name`, `slug`, `role`, and `permissions`.
- Do not query `Workspace.logo`; it is not in the current schema and belongs to
  0004.
- On successful workspace load, call `writeLastWorkspaceSlug(workspace.slug)`.
- On null workspace, render `RouteNotFoundState` without revealing whether the
  slug exists.
- On query error, render `RouteErrorState` with retry.
- Implement a workspace switcher from bootstrap memberships. It should use the
  existing last-workspace storage helper and navigate to the selected
  workspace's events route.
- Implement a user menu by reusing `useLogout`.
- Implement permission-aware navigation conservatively:
  - Events is visible for active workspace members.
  - Members should be visible only when the viewer has the relevant
    member-view permission.
  - Settings should be visible only when the viewer has a relevant workspace
    update/settings permission.
  - If canonical permission keys differ from old docs, use the current seeded
    constants and update this task with the exact names.
- Recent events can be added in task 08 after the events query hook exists.
  Do not block the shell on a second query solely for decoration.

## Likely files touched

- `apps/dashboard/src/routes/_app/route.tsx`
- `apps/dashboard/src/routes/_app/$workspaceSlug/route.tsx`
- `apps/dashboard/src/routes/_app/$workspaceSlug/index.tsx`
- `apps/dashboard/src/components/layout/dashboard-layout.tsx`
- `apps/dashboard/src/components/shell/dashboard-sidebar.tsx`
- `apps/dashboard/src/components/shell/dashboard-topbar.tsx`
- `apps/dashboard/src/components/shell/workspace-switcher.tsx`
- `apps/dashboard/src/components/shell/sidebar-nav.tsx`
- `apps/dashboard/src/components/shell/user-menu.tsx`
- `apps/dashboard/src/components/shell/breadcrumbs.tsx`
- `apps/dashboard/src/graphql/queries/workspace-by-slug.ts`
- `apps/dashboard/src/modules/workspaces/api/use-workspace-by-slug.ts`
- `apps/dashboard/src/modules/workspaces/context/workspace-context.tsx`
- `apps/dashboard/src/lib/permissions.ts`
- `packages/i18n/src/locales/en.ts`

## Acceptance criteria

- `/workspaces` and `/workspaces/new` remain authenticated but do not require a
  workspace boundary.
- `/:workspaceSlug` fetches `workspaceBySlug` once at the boundary.
- Child workspace routes can consume the active workspace without duplicating
  the query.
- Valid workspace loads update `runsheet.lastWorkspaceSlug`.
- Null workspace loads render the same not-found UI for missing and
  inaccessible workspaces.
- Query errors render a retryable error state.
- `/:workspaceSlug` redirects to `/:workspaceSlug/events`.
- The shell includes sidebar nav, workspace switcher, user menu, topbar, and a
  main content area.
- Mobile navigation uses the existing sidebar/sheet primitives.
- Nav actions do not expose future modules or unfinished mutating flows.
- Icon-only controls have accessible labels.

## Test requirements

- Add tests only for pure helpers, such as:
  - permission helper behavior
  - workspace switcher target building
  - breadcrumb label/route mapping if extracted
- Run:
  - `pnpm codegen`
  - `pnpm --filter @runsheet/dashboard typecheck`
  - `pnpm --filter @runsheet/dashboard test`

## Out of scope

- Workspace creation/list pages. See task 06.
- Events table implementation. See task 08.
- Full members/settings behavior.
- Workspace logos or user avatar file conversion. See spec 0004.
