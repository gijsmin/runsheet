# 09. Dashboard Time & region section rewrite

## Goal

Rewrite `apps/dashboard/src/modules/workspaces/settings/components/time-region-section.tsx`
in place to render a real autosaving form for `defaultTimezone`,
`defaultLocale`, and `startOfWeek`. Reuse the searchable Combobox
shape from the account/timezone field, the autosave conventions
from the workspace identity form, and the existing settings panel
primitives. Extend the workspace activity-format `FIELD_LABELS`
map so deltas render with human-readable labels.

## Dependencies

- 08 (dashboard GraphQL documents + hooks return and accept the
  three new fields).

## Scope

- Rewrite `apps/dashboard/src/modules/workspaces/settings/components/time-region-section.tsx`:
  - Accept `{ readOnly: boolean; workspace: WorkspaceSettingsRecord }`
    props matching the shape used by `WorkspaceSettingsForm`.
  - Render three rows inside the existing `SettingsPanel` /
    `SettingsPanelGroup` (do not change the panel's title or
    section heading):
    1. **Default timezone** — searchable Combobox from
       `@runsheet/ui` (clone the shape of
       `apps/dashboard/src/modules/account/components/timezone-field.tsx`),
       options from `getTimezoneOptions()` at
       `apps/dashboard/src/modules/account/lib/timezone-options.ts`.
       Combobox supports "Clear" → writes `null`.
    2. **Default locale** — searchable Combobox, options from
       `workspaceLocaleValues` exported by `@runsheet/validation`.
       Combobox supports "Clear" → writes `null`.
    3. **Start of week** — Combobox or short Select with two
       options sourced from the SDL enum / a local mapping.
       Supports "Clear" → writes `null`. Label map:
       - `sunday` → "Sunday"
       - `monday` → "Monday"
  - Autosave: each Combobox `onValueChange` calls a
    `commitField('defaultTimezone' | 'defaultLocale' | 'startOfWeek')`
    helper backed by the existing autosave conventions used in
    `WorkspaceSettingsForm` (`useAutosaveForm` /
    `react-hook-form` with `Controller`).
  - Per-field saving / saved status indicator via
    `SettingsInlineStatus` (or the equivalent primitive used by
    the identity form).
  - Permission gating: read `workspace.permissions.includes("workspace.update")`
    from the active workspace context. When false, set
    `disabled` / `aria-disabled="true"` on every control; do not
    wire `commitField`. Do not hide the section.
  - Fallback copy when a value is `null`:
    - Timezone Combobox placeholder: i18n key
      `workspaceSettings.timeRegion.defaultTimezone.fallback`
      → "Uses browser default".
    - Locale Combobox placeholder: i18n key
      `workspaceSettings.timeRegion.defaultLocale.fallback`
      → "Uses viewer locale".
    - Start-of-week placeholder: i18n key
      `workspaceSettings.timeRegion.startOfWeek.fallback`
      → "Uses locale default".
  - Inline timezone preview under the timezone row only: render
    localized preview copy using i18n key
    `workspaceSettings.timeRegion.defaultTimezone.preview` and the
    fallback-resolver helper from task 10. Use `role="status"` and
    `aria-live="polite"` on the preview/status element so screen
    readers announce changes.
  - One mutation call per field commit. The backend collapses
    multi-field changes only when they arrive in the same payload;
    here every change is single-field, which matches the
    identity-form convention.
- Extend `apps/dashboard/src/modules/workspaces/activity/lib/activity-format.ts`:
  - Add `FIELD_LABELS["default_timezone"] = "Default timezone"`.
  - Add `FIELD_LABELS["default_locale"] = "Default locale"`.
  - Add `FIELD_LABELS["start_of_week"] = "Start of week"`.
  - Do **not** remove existing entries (e.g. `timezone` for events).

## Non-scope

- Pure helpers — task 10.
- i18n key file changes — task 11.
- Pure-helper unit tests — task 12.
- Tests / RTL / jsdom — disallowed by repo convention.

## Implementation Notes

- Per [`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md)
  and [operating-manual.md §13](../../dev/operating-manual.md), do
  not introduce React Testing Library, jsdom, `*.test.tsx`, or any
  rendering-based tests. UI verification happens via the preview
  workflow.
- Per [operating-manual.md §9](../../dev/operating-manual.md),
  components import hooks only — never raw gql.tada documents.
- Match the file naming used by neighbors:
  `time-region-section.tsx` stays as the entry component;
  per-control sub-components live alongside if extracted; pure
  helpers go in `lib/` (see task 10).
- The "Clear" affordance on each Combobox should match the
  account/timezone-field behavior — review that file for the
  current pattern before implementing.
- Avoid premature abstraction: three rows that look alike are
  fine; do not extract a generic "PreferenceComboboxRow" until a
  fourth caller appears.
- The preview helper (task 10) accepts `null` and returns the
  resolved viewer timezone via `Intl.DateTimeFormat().resolvedOptions().timeZone`.
  Do not call `Intl` inline in the component; route through the
  helper so task 12 can unit-test it.
- Per the spec's "What this controls today" note, the section
  header subtitle should set expectations clearly. Use the i18n
  key `workspaceSettings.timeRegion.subtitle` (task 11) rather
  than hard-coding copy here.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/settings/components/time-region-section.tsx`
- `apps/dashboard/src/modules/workspaces/activity/lib/activity-format.ts`
- `apps/dashboard/src/modules/workspaces/settings/components/workspace-settings-index-page.tsx`
  (consumer — verify the existing `<TimeRegionSection />` call
  site still compiles with the new prop set; adjust the call to
  pass `readOnly` and `workspace` if it does not already)
- `apps/dashboard/src/modules/workspaces/settings/api/use-workspace-settings.ts`
  (consumer — extend `WorkspaceSettingsRecord` to include the new
  fields if task 08 did not already)
- `apps/dashboard/src/modules/account/components/timezone-field.tsx`
  (reference only)
- `apps/dashboard/src/modules/account/lib/timezone-options.ts`
  (consumer)

## Acceptance Criteria

- The Time & region section renders three Combobox rows that
  autosave individually on selection / clear.
- Without `workspace.update`, all controls are read-only
  (`aria-disabled="true"`) and no autosave fires.
- Each null value renders the documented fallback copy ("Uses
  browser default" / "Uses viewer locale" / "Uses locale
  default") sourced from i18n keys defined in task 11.
- A timezone preview under the timezone row updates when the
  value changes and announces via `role="status"` and
  `aria-live="polite"`.
- The workspace activity feed renders the three new field deltas
  with the documented labels ("Default timezone", "Default
  locale", "Start of week").
- `pnpm typecheck` passes.

## Test Expectations

- Pure helpers (task 10) are unit-tested in task 12. This task
  does not add any tests. UI verification happens via the
  preview workflow during manual QA in task 13.

## Permission / Security Notes

- Frontend gating is convenience only. The backend rejects
  unauthorized mutations regardless of the UI state (see task
  06).
- Do not call any Combobox `onValueChange` handler that would fire
  a mutation when `readOnly` is true; the simplest implementation
  is to omit `onValueChange` in that case.

## Activity Logging Notes

- The dashboard does not write activity directly; the backend
  writes one row per `updateWorkspace` mutation. The `FIELD_LABELS`
  extension in this task makes the rendered humanized labels
  correct without changing the underlying snake_case keys.

## Handoff Notes

- Task 10 implements the pure helpers (payload builder, fallback
  resolver, error mapper, option mapping) that this section
  consumes.
- Task 11 owns the i18n keys referenced here.
- Task 12 unit-tests every helper this section imports.
- Task 13 walks through the section in the preview workflow.
