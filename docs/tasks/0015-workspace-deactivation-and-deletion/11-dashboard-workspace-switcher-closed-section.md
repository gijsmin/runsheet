# 11. Dashboard workspace switcher — Closed section

## Goal

Partition the workspace switcher into active and Closed groups, per
[0015 §UI Notes](../../specs/0015-workspace-deactivation-and-deletion.md)
and [§Decisions Applied (D10)](../../specs/0015-workspace-deactivation-and-deletion.md).

## Dependencies

- Task 09 (bootstrap query exposes per-membership deactivation
  flag).

## Scope

- Update
  `apps/dashboard/src/components/shell/workspace-switcher.tsx`
  (current location):
  - Partition memberships into `active[]` and `closed[]` using a
    new pure helper
    `partitionWorkspaceMembershipsByDeactivation` (or extend the
    existing `sortWorkspaceMemberships` helper — pick the
    cleaner change).
  - The closed group is included only when the viewer is the
    Owner-system-role on at least one deactivated workspace.
  - Render the active group first (existing behavior unchanged),
    then a `DropdownMenuSeparator`, then the closed group with a
    `DropdownMenuLabel` ("Closed", i18n key from task 13), then the
    existing trailing items ("Create workspace", etc.).
  - Each closed row shows the workspace avatar with a muted
    overlay, the name, and a small "Deactivated" badge.
  - Selecting a closed row navigates to
    `/:workspaceSlug/closed` (route added by task 12).
- Update the recent-workspace boot logic to exclude deactivated
  workspaces:
  - Find the helper that reads / writes `lastWorkspaceSlug`
    (likely `apps/dashboard/src/lib/last-workspace-slug.ts` or
    similar). Ensure it never persists a deactivated slug and
    never auto-redirects into a deactivated workspace on app
    boot.
- Update the workspaces list route
  (`apps/dashboard/src/routes/_app/workspaces/index.tsx` or
  equivalent) so that:
  - The list displays active workspaces as today.
  - Below them, a Closed section appears only when the viewer
    is Owner-of-record of any deactivated workspace. Each row
    has a "Restore" CTA that links to `/:workspaceSlug/closed`.
  - When the user has just deactivated a workspace (detected via
    bootstrap state or a URL flag from the redirect in task 10),
    show an inline `role="status"` success banner anchored to
    the deactivated workspace row. Use a transient signal (e.g. a
    search param like `?deactivated=<slug>` set by task 10) so the
    banner appears only once per navigation.

## Non-scope

- Restore surface UI (task 12).
- Danger zone affordance (task 10).
- i18n strings (task 13).
- Tests (task 14).

## Implementation Notes

- The switcher must not render closed workspaces in their normal
  hover/active-state styles; the muted overlay clarifies their
  state.
- Closed rows are keyboard-navigable but visually demoted. ARIA:
  each closed row gets `aria-describedby` pointing at a hidden
  description ("Closed workspace. Opens the restore page.") and
  visible "Deactivated" badge.
- The partition helper takes the full membership list and the
  viewer's role per membership, returning `{ active, closed }`.
  Keep it pure so task 14 can test it.
- The workspaces-list page's "Restore" CTA reuses the existing
  primary-link styling for a positive (non-destructive) action.

## Likely Files / Modules

- `apps/dashboard/src/components/shell/workspace-switcher.tsx`
- `apps/dashboard/src/components/shell/lib/partition-workspace-memberships.ts` (new)
- `apps/dashboard/src/lib/last-workspace-slug.ts` (or current location)
- `apps/dashboard/src/routes/_app/workspaces/index.tsx` (or current location)
- `apps/dashboard/src/routes/_app/workspaces/components/closed-workspaces-section.tsx` (new)

## Acceptance Criteria

- Switcher renders active workspaces as today.
- Closed group renders only for Owner-of-record of at least one
  deactivated workspace.
- Selecting a closed row navigates to `/:workspaceSlug/closed`.
- `lastWorkspaceSlug` never auto-redirects into a deactivated
  workspace.
- Workspaces-list page shows a Closed section and a success
  banner after a fresh deactivation redirect.
- The active list and recent-workspace boot logic exclude
  deactivated workspaces.

## Test Expectations

- Pure-helper tests for the partition helper live in task 14.

## Permission / Security Notes

- Frontend partition is convenience only; the backend bootstrap
  query already filters by membership scope.

## Activity Logging Notes

- N/A on the dashboard.

## Handoff Notes

- Task 12 implements the restore surface that closed-row clicks
  navigate to.
