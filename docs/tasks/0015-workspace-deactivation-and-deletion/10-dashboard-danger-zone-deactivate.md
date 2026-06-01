# 10. Dashboard Danger zone "Deactivate workspace" affordance

## Goal

Activate the Danger zone deactivation row per
[0015 §UI Notes](../../specs/0015-workspace-deactivation-and-deletion.md).

## Dependencies

- Task 09 (mutation hook).

## Scope

- Update the Danger zone section in
  `apps/dashboard/src/modules/workspaces/settings/components/danger-zone-section.tsx`
  (or current equivalent) so the previously-disabled "Delete
  workspace" row becomes an active "Deactivate workspace" row.
- Visibility: only the workspace Owner sees the row enabled. Non-
  Owner members see the row disabled with helper copy from task
  13 ("Only the workspace Owner can deactivate this workspace.").
  Use the existing viewer-role / permission-check helpers; do not
  invent a new pattern.
- Clicking the row opens a destructive confirmation dialog
  (`deactivate-workspace-dialog.tsx` new component, using
  the existing `@runsheet/ui` destructive dialog primitive — the
  same primitive 0014 uses for Leave workspace and Transfer
  ownership).
- Dialog content:
  - Title (i18n key from task 13).
  - Body: short product description (members lose access, restore
    available later, no data is removed).
  - Confirmation input: typed workspace-name confirmation. The
    destructive button is disabled until the trimmed, case-
    insensitive value matches the workspace name. Use the
    matcher helper added in task 14 to keep the predicate testable.
  - Buttons: Cancel (default focus on the input — but Cancel is
    the safe button; ensure Escape behaves as Cancel via the
    dialog primitive's built-in behavior).
- On submit, call `useDeactivateWorkspace` from task 09.
- On success:
  - Refetch `AppBootstrapQuery`.
  - Navigate to `/workspaces` using TanStack Router's `navigate({ to: '/workspaces' })`.
  - The inline success banner on `/workspaces` is rendered by the
    workspaces list route (task 11 owns its read path; this task
    only triggers the redirect — the banner anchors itself to
    the most recently deactivated workspace from the bootstrap
    state).
- Error mapping:
  - `WORKSPACE_ALREADY_DEACTIVATED` → treat as success: refetch
    bootstrap, redirect to `/workspaces`, banner reads the
    deactivated state.
  - `NOT_FOUND` / `FORBIDDEN` → close dialog, toast "You can no
    longer deactivate this workspace.".
  - Network / unknown → inline `AlertMessage` (tone `error`) above
    the input; destructive button re-enabled; typed value
    preserved.

## Non-scope

- Switcher UI (task 11).
- Restore surface (task 12).
- i18n key implementation (task 13).
- Tests (task 14).

## Implementation Notes

- The active flow uses the locked verb "Deactivate"; the existing
  i18n key `workspaceSettings.dangerZone.delete.*` may be retained
  to minimize churn (task 13 makes the final call on key naming).
- Focus management: focus enters the typed-confirmation input on
  open; Escape behaves as Cancel; focus returns to the trigger
  on close.
- Mobile: the dialog auto-converts to a bottom sheet via the
  existing primitive; no extra work needed.
- The dialog must not auto-submit on Enter — Enter inside the
  typed input commits the value, but the destructive button still
  requires an explicit click. Mirror 0014's pattern.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/settings/components/danger-zone-section.tsx`
- `apps/dashboard/src/modules/workspaces/settings/components/deactivate-workspace-dialog.tsx` (new)
- `apps/dashboard/src/modules/workspaces/settings/lib/deactivate-workspace-confirmation.ts` (new — the typed-name matcher; pure)
- `apps/dashboard/src/modules/workspaces/settings/lib/workspace-lifecycle-error-map.ts` (new — pure error mapper)

## Acceptance Criteria

- Danger zone row is enabled only for Owners.
- Dialog opens with the documented content and typed-name gate.
- Submit triggers the mutation hook from task 09.
- Success refetches bootstrap and redirects to `/workspaces`.
- Each documented error code maps to the documented UX.
- Visual fidelity is consistent with the existing Danger zone
  rows added by 0014 (Transfer ownership / Leave workspace).

## Test Expectations

- Pure-helper tests for the typed-name confirmation and lifecycle
  error mapper live in task 14.

## Permission / Security Notes

- Backend re-validates the Owner check; the frontend permission
  guard is convenience only.

## Activity Logging Notes

- N/A on the dashboard.

## Handoff Notes

- Task 11 wires the switcher; the success-banner rendering on
  `/workspaces` is part of task 11's scope because that route
  owns the workspaces-list page.
