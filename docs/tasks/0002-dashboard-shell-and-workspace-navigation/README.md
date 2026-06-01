# 0002 Dashboard Shell and Workspace Navigation Tasks

Status: shipped.

Use this directory with
`docs/specs/0002-dashboard-shell-and-workspace-navigation.md`. Tasks 01–10
represent the original implementation slice; all have landed in `main`. The
shell has since been refactored to the slot-based `RouteShell` pattern (see
commit `015f5ef`, `apps/dashboard/src/components/shell/route-shell/`); the
original spec text refers to the older `DashboardLayout` + `RouteChrome`
naming, which is now legacy. Treat any later task that mentions "RouteChrome"
as referring to the same shell concept.

When a task file conflicts with the current codebase, prefer the codebase as
source of truth and treat the task as historical.

## Current status

- `01-backend-surface-for-dashboard-shell.md` - shipped. The API exposes
  workspace, invitation, role, permission, event, event-date, and
  event-membership GraphQL surfaces.
- `02-dashboard-app-skeleton-and-router.md` - shipped. TanStack Router routes
  live under `apps/dashboard/src/routes/`.
- `03-shared-visual-primitives-and-data-display.md` - shipped. `EntityAvatar`,
  `ImagePlaceholder`, `WorkspaceAvatar`, and the broader `@runsheet/ui`
  primitives are in place. Additional data-display components are added by
  consumer specs as needed (e.g. 0006, 0007).
- `04-auth-routes-and-index-redirect.md` - shipped. Auth routes, bootstrap
  state (`AppBootstrapQuery`), last-workspace storage, and root redirect
  helpers exist.
- `05-invitation-acceptance-flow.md` - shipped. Token-safety constraints
  preserved.
- `06-workspace-onboarding-and-creation.md` - shipped. `/workspaces`,
  `/workspaces/new`, and the post-create redirect to `/:workspaceSlug/events`
  are implemented. The empty `_invite/` and `_onboarding/` route folders left
  over from the rename in commit `d51fde7` have been removed.
- `07-authenticated-shell-and-workspace-route-boundary.md` - shipped (with
  the RouteShell refactor on top). `DashboardLayout` consumes the
  `RouteShellProvider`/`useRouteShell` slot system and the workspace boundary
  at `_app/$workspaceSlug/route.tsx` resolves the workspace via
  `workspaceBySlug`.
- `08-events-index-and-placeholder-pages.md` - shipped for the events index;
  event detail (`/:workspaceSlug/events/:eventId`) remains a lightweight
  placeholder owned by future event-dashboard specs.
- `09-i18n-accessibility-and-polish.md` - shipped for the surfaces 0002
  defines. Per-feature i18n namespaces (`workspaceSettings.*`, `members.*`,
  `roles.*`) are added by their respective specs.
- `10-tests-and-hardening.md` - shipped for the surfaces 0002 defines, using
  the dashboard-tests rules in `docs/dev/operating-manual.md` §13.

## Follow-up surfaces owned elsewhere

- Workspace identity settings (logo, name, slug, time/region placeholder,
  danger zone) → 0005.
- Workspace members & invitations → 0006.
- Workspace roles & permissions → 0007.
- User account & profile, account menu destination → 0009.
- Workspace activity feed → 0013.
