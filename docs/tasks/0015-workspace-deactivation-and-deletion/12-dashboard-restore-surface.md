# 12. Dashboard restore surface

## Goal

Implement the read-only restore surface at `/:workspaceSlug/closed`
per [0015 §UI Notes](../../specs/0015-workspace-deactivation-and-deletion.md).

## Dependencies

- Task 09 (`restorableWorkspace` query hook + restore mutation
  hook).
- Task 11 (switcher closed-group navigation).

## Scope

- Add the route
  `apps/dashboard/src/routes/_app/$workspaceSlug/closed.tsx` (or
  the location implied by the existing TanStack Router file-based
  routing convention).
- The route lives under the workspace boundary but bypasses the
  normal workspace-status guard by sourcing its data from the
  `restorableWorkspace` query (which uses `allowDeactivated: true`
  on the backend; see task 05).
- Render-decision logic:
  - If `restorableWorkspace` returns null → standard 404 page.
  - If the workspace is active (the query returns null in that
    case) → 404 as well; the user has no business on this page.
  - If the workspace is deactivated → render the restore page.
- Layout: a minimal full-page centered card (no sidebar). The
  restore route uses the `_app` layout's outer chrome but does
  not render the workspace shell (sidebar / nav). Use the
  existing layout primitive used by `/workspaces/new` if it fits;
  otherwise compose a small `RestoreLayout` shell within this
  route.
- Card content:
  - Workspace logo (from `Workspace.logo`, unchanged) + name.
  - A `Deactivated` status badge.
  - One or two lines stating when it was deactivated and (if
    available) who deactivated it.
  - Primary action: "Restore workspace" (affirmative — not
    destructive). One click; no second confirmation. Calls
    `useRestoreWorkspace`.
  - Secondary action: "Back to workspaces" (text link to
    `/workspaces`).
- On restore success:
  - Refetch `AppBootstrapQuery`.
  - Navigate to the workspace's events page (`/:workspaceSlug/events`
    or the equivalent default landing route).
- Error mapping:
  - `WORKSPACE_NOT_DEACTIVATED` → treat as success: refetch,
    redirect to the events page.
  - `NOT_FOUND` / `FORBIDDEN` → toast "You can no longer restore
    this workspace.", navigate to `/workspaces`.
  - Network / unknown → inline `AlertMessage` tone `error` above
    the primary action; affirmative button re-enabled.

## Non-scope

- Switcher Closed group (task 11).
- Danger zone affordance (task 10).
- i18n strings (task 13).
- Tests (task 14).
- Ops/admin restore surface (out of scope; future work).

## Implementation Notes

- The route's auth wrapper must NOT call the standard
  `requireWorkspacePermission` path that includes the
  deactivation check; instead, it relies on the
  `restorableWorkspace` query, which the resolver already
  authorizes with `allowDeactivated: true` and the Owner-system-
  role check.
- Mobile: the card stacks full-width; the primary button is
  full-width on `< sm` breakpoints.
- Accessibility: the heading announces the workspace name and
  state; the primary button is the default focus.

## Likely Files / Modules

- `apps/dashboard/src/routes/_app/$workspaceSlug/closed.tsx` (new)
- `apps/dashboard/src/modules/workspaces/closure/components/restore-workspace-page.tsx` (new)
- `apps/dashboard/src/modules/workspaces/closure/lib/restore-render-decision.ts` (new — pure helper consumed by task 14)
- `apps/dashboard/src/modules/workspaces/closure/lib/map-restore-error.ts` (new — pure error mapper)

## Acceptance Criteria

- `/:workspaceSlug/closed` renders only for the Owner of a
  deactivated workspace.
- Active workspaces and non-Owner callers see the standard 404.
- One-click restore works and lands the user on the workspace's
  default landing page.
- Error mapping behaves as documented.

## Test Expectations

- Pure-helper tests for the restore-render-decision and error
  mappers live in task 14.

## Permission / Security Notes

- The route relies on the `restorableWorkspace` query's
  Owner-of-record check. There is no client-side trust of the
  URL parameter beyond using it to call the query.

## Activity Logging Notes

- N/A on the dashboard.

## Handoff Notes

- Task 13 adds the i18n keys this page consumes.
- Task 15 includes a manual QA path for the restore flow.
