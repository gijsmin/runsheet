# 13. i18n and accessibility

## Goal

Add English source copy for the active deactivation flow and the
restore surface; finalize accessibility annotations across tasks
10–12 per [0015 §UI Notes](../../specs/0015-workspace-deactivation-and-deletion.md).

## Dependencies

- Task 10 (Danger zone affordance).
- Task 11 (switcher Closed group + workspaces-list banner).
- Task 12 (restore surface).

## Scope

- Add English source strings to
  `packages/i18n/src/locales/en/workspace-settings.ts` (existing
  bundle):
  - Replace the visible strings under
    `workspaceSettings.dangerZone.delete.*` (the key path is
    retained to minimize churn; see decision in task 10) with
    "Deactivate" wording. For example:
    - `dangerZone.delete.helper`: short product description.
    - `dangerZone.delete.button`: "Deactivate workspace…".
    - `dangerZone.delete.confirmDialog.title`:
      "Deactivate {workspaceName}?"
    - `dangerZone.delete.confirmDialog.body`: short body copy.
    - `dangerZone.delete.confirmDialog.confirmInputLabel`:
      "Type {workspaceName} to confirm".
    - `dangerZone.delete.confirmDialog.confirm`: "Deactivate
      workspace".
    - `dangerZone.delete.confirmDialog.cancel`: "Cancel".
    - `dangerZone.delete.errors.*`: error-mapping strings used by
      task 10's mapper.
  - Optional: introduce parallel keys under
    `dangerZone.deactivate.*` and deprecate the old keys; pick
    one approach and document it in the PR. The simpler option is
    to retain the existing key path with new English source
    strings; key renames cost translation churn.
- Add restore-surface keys under the workspaces locale bundle:
  `packages/i18n/src/locales/en/workspaces.ts`:
  - `workspaces.closed.title`: "{workspaceName} is deactivated".
  - `workspaces.closed.subtitle`: short context line.
  - `workspaces.closed.deactivatedMeta`: "Deactivated by
    {actorName} on {deactivatedAt}." (`actorName` may be null;
    use the existing helper to fall back to "an Owner" when
    name is unavailable.)
  - `workspaces.closed.restore`: "Restore workspace".
  - `workspaces.closed.backToWorkspaces`: "Back to workspaces".
  - `workspaces.closed.errors.*`: error-mapping strings for task
    12's mapper.
- Add switcher closed-group strings:
  - `shell.workspaceSwitcher.closedWorkspaces`: "Deactivated workspaces".
  - `shell.workspaceSwitcher.closedBadge`: "Deactivated".
  - `shell.workspaceSwitcher.closedDescription`: "Deactivated
    workspace. Opens the restore page.".
- Add workspaces-list page strings:
  - `workspaces.picker.closedTitle`: "Deactivated workspaces".
  - `workspaces.successBanner.deactivated`: "{workspaceName} was
    deactivated. Open the Deactivated workspaces section to restore
    it.".
- Register the new bundle(s) in the i18n index per the existing
  pattern.

Accessibility checks across tasks 10–12:

- Dialog (task 10): focus enters the typed-confirmation input;
  Escape behaves as Cancel; focus returns to the trigger on
  close; destructive button is disabled with `aria-disabled="true"`
  until typed value matches.
- Switcher (task 11): closed rows include `aria-describedby`
  pointing at the visually-hidden description from the i18n
  key. Visible "Deactivated" badge is keyboard-reachable.
- Restore page (task 12): heading announces workspace name and
  state; primary button is the default focus. Mobile layout is
  full-width.

Translation review note (D14):

- The locked English source verb is "Deactivate". A short note in
  the PR description should remind reviewers to queue translation
  work for the other locales (currently only `en` ships per
  `packages/i18n/src/locales/`). This task does not add other
  locales.

## Non-scope

- Adding new locales beyond English.
- Rewording the existing 0014 i18n strings.
- Tests (task 14).

## Implementation Notes

- The existing helper key path
  `workspaceSettings.dangerZone.delete.*` was previously
  neutralized to a generic "Workspace closure isn't available
  yet…" message. This task replaces those neutral strings with
  the active-flow English source under the locked "Deactivate"
  verb.
- Variables follow the existing `{variableName}` convention used
  across the i18n bundle.
- Do not promise hard deletion, grace period, or scheduled
  deletion anywhere in copy.

## Likely Files / Modules

- `packages/i18n/src/locales/en/workspace-settings.ts`
- `packages/i18n/src/locales/en/workspace-closed.ts` (new)
- `packages/i18n/src/locales/en/shell.ts` (extend with the
  workspace-switcher closed-group keys)
- `packages/i18n/src/locales/en/workspaces.ts` (or current
  location for the workspaces-list page)
- `packages/i18n/src/index.ts` (register new bundle)

## Acceptance Criteria

- All visible source strings used by tasks 10–12 are present in
  the i18n bundle.
- No string promises hard deletion, scheduled deletion, or a
  grace period.
- Accessibility annotations across tasks 10–12 are confirmed
  consistent with the existing pattern.

## Test Expectations

- Pure-helper tests in task 14 reference these keys for error
  mapping coverage.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A on the dashboard.

## Handoff Notes

- Task 14 picks up the helper tests.
- Task 15 includes a manual a11y check (keyboard navigation,
  screen-reader announcement) per the spec.
