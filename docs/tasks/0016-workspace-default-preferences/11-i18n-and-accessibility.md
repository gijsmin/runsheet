# 11. i18n + accessibility

## Goal

Replace the placeholder copy under `workspaceSettings.timeRegion.*`
with real localized strings for the three fields, including
labels, helpers, fallback copy, the timezone preview, the
start-of-week option labels, and the new error messages. Remove
the obsolete `comingSoon` keys. Polish the accessibility wiring of
the rewritten section.

## Dependencies

- 09 (section structure + i18n key references defined).
- 10 (helpers reference the new error keys).

## Scope

- Update `packages/i18n/src/locales/en/workspace-settings.ts` (or
  the existing English locale file that owns
  `workspaceSettings.timeRegion.*`):
  - **Remove** the existing placeholder keys that the old
    cosmetic Time & region section relied on, including any
    `comingSoon`, `disabled`, or stale placeholder keys that no
    longer apply.
  - **Add** under `workspaceSettings.timeRegion`:
    - `title` — section title (e.g. "Time & region"); reuse the
      existing value if it already reads well.
    - `subtitle` — "These workspace defaults are stored on the
      workspace record. Future event creation will use the
      default timezone to prefill new events; reports and the
      activity feed continue to use viewer-local formatting."
      (or shorter equivalent; goal is to set expectations).
    - `defaultTimezone.label` — "Default timezone".
    - `defaultTimezone.helper` — short explanation that this
      pre-fills new events.
    - `defaultTimezone.fallback` — "Uses browser default".
    - `defaultTimezone.preview` — "{time} in {timezone}" (use
      `{time}` and `{timezone}` as interpolation tokens).
    - `defaultLocale.label` — "Default locale".
    - `defaultLocale.helper` — short explanation that this
      governs date and number formatting only.
    - `defaultLocale.fallback` — "Uses viewer locale".
    - `startOfWeek.label` — "Start of week".
    - `startOfWeek.helper` — short explanation that this affects
      workspace-wide calendars.
    - `startOfWeek.fallback` — "Uses locale default".
    - `startOfWeek.options.sunday` — "Sunday".
    - `startOfWeek.options.monday` — "Monday".
    - `errors.invalidTimezone` — friendly message for
      `INVALID_TIMEZONE` (e.g. "Choose a valid timezone.").
    - `errors.invalidLocale` — friendly message for the curated
      locale rejection.
    - `errors.invalidStartOfWeek` — friendly message for the
      start-of-week enum rejection.
- If any other active locale files exist under
  `packages/i18n/src/locales/`, keep them in sync (today the
  repo is English-only per `packages/i18n/src/types.ts`, but
  confirm during work).
- Accessibility polish in `time-region-section.tsx` (touched in
  task 09 — confirm the following here so task 11 doubles as the
  a11y review):
  - Each row uses `SettingsPanelRow` with `aria-labelledby`
    pointing at the row label `id`.
  - Helper copy and the inline preview are associated via
    `aria-describedby`.
  - Disabled / read-only state uses `aria-disabled="true"` on the
    Combobox triggers.
  - The timezone preview region has `role="status"` and
    `aria-live="polite"` so screen readers announce changes.
  - Focus order is timezone → locale → start-of-week → (next
    section).
  - Mobile (`@media (max-width: ...)`): Combobox triggers go
    full-width; the row layout stacks via existing
    `SettingsPanelRow` behavior.

## Non-scope

- Section component implementation — task 09 (this task only
  confirms the a11y wiring is correct and complete).
- Helpers — task 10.
- Tests — task 12.
- Adding any new locale beyond English.

## Implementation Notes

- Per [operating-manual.md §9](../../dev/operating-manual.md) and
  [`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md),
  use the existing tokens (`text-text-3`, `bg-surface`, etc.) for
  visual styling. Do not introduce new tokens.
- The `subtitle` is intentionally explanatory — it sets the
  expectation that today's defaults do not yet drive event-form
  or report behavior. Resist the temptation to omit it.
- The preview interpolation token names must match the helper
  contract from task 10 (`{time}` and `{timezone}` for
  `defaultTimezone.preview`). Cross-check before merging.
- Error keys must match what task 10's `mapTimeRegionError`
  emits. Cross-check before merging.
- Remove only keys that are clearly obsolete (the cosmetic
  placeholder ones). Do not break shared keys that the rest of
  the settings page uses (`workspaceSettings.title`,
  `workspaceSettings.subtitle`, `workspaceSettings.identity.*`,
  `workspaceSettings.dangerZone.*`).

## Likely Files / Modules

- `packages/i18n/src/locales/en/workspace-settings.ts` (or the
  file that today owns `workspaceSettings.timeRegion.*`)
- `apps/dashboard/src/modules/workspaces/settings/components/time-region-section.tsx`
  (confirm a11y wiring; touched by task 09)

## Acceptance Criteria

- Every i18n key referenced by `time-region-section.tsx` and the
  pure helpers from task 10 resolves to a real localized string.
- The obsolete `comingSoon` keys are removed; no dead key remains.
- `pnpm typecheck` passes (the i18n package's typed key map keeps
  this honest).
- The rendered section is announced correctly to screen readers:
  each row reads its label and helper; the timezone preview
  announces changes; the disabled state announces as disabled.
- Keyboard tab order traverses timezone → locale →
  start-of-week → next section.

## Test Expectations

- Pure-helper coverage lives in task 12. Visual / accessibility
  verification lives in the preview workflow during task 13.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 12 unit-tests the helpers referenced here.
- Task 13 runs the manual QA pass that visually and a11y-verifies
  the rendered section.
