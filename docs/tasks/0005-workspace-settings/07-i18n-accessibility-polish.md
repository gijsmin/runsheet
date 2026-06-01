# 07. i18n and accessibility polish

## Goal

Land the `workspaceSettings.*` i18n namespace in `@runsheet/i18n` and verify
the page's accessibility, keyboard, and mobile behavior matches the spec.

## Context

[0005-workspace-settings.md §i18n](../../specs/0005-workspace-settings.md)
mandates a new `workspaceSettings.*` namespace and reuse of `common.*` and
`errors.*` namespaces. §Accessibility specifies `<section>` + `aria-labelledby`
wrappers, the `app.runsheet.events/` slug prefix as `aria-hidden="true"` with a
screen-reader-only host suffix, autosave keyboard behavior, and disabled
placeholders with `aria-disabled` and helper-tooltip wiring. §Mobile
specifies vertical stacking with no sticky save footer.

## Dependencies

- 03 workspace-identity-form-ui, 04 slug-change-confirmation,
  05 workspace-logo-integration, 06 time-region-and-danger-zone-placeholders.
  All four contribute placeholder i18n keys that Task 07 finalizes.

## Scope

- Add the `workspaceSettings.*` namespace under
  `packages/i18n/src/locales/en/` (and any active locales the dashboard
  already supports). Populate keys for:
  - `workspaceSettings.title`, `workspaceSettings.subtitle`
  - `workspaceSettings.identity.title`, `workspaceSettings.identity.subtitle`
  - `workspaceSettings.identity.name.label`,
    `workspaceSettings.identity.name.helper`
  - `workspaceSettings.identity.slug.label`,
    `workspaceSettings.identity.slug.helper`
  - `workspaceSettings.identity.saving`,
    `workspaceSettings.identity.saved`
  - `workspaceSettings.identity.slug.changed` (success toast)
  - `workspaceSettings.identity.slug.confirmDialog.title`,
    `workspaceSettings.identity.slug.confirmDialog.body`,
    `workspaceSettings.identity.slug.confirmDialog.confirm`,
    `workspaceSettings.identity.slug.confirmDialog.cancel`
  - `workspaceSettings.identity.logo.label`,
    `workspaceSettings.identity.logo.helper`,
    `workspaceSettings.identity.logo.actions.attach`,
    `workspaceSettings.identity.logo.actions.replace`,
    `workspaceSettings.identity.logo.actions.remove`,
    `workspaceSettings.identity.logo.removeConfirmDialog.title`,
    `workspaceSettings.identity.logo.placeholderComingSoon`
  - `workspaceSettings.timeRegion.title`,
    `workspaceSettings.timeRegion.subtitle`,
    `workspaceSettings.timeRegion.timezone.label`,
    `workspaceSettings.timeRegion.timezone.disabledHelper`,
    `workspaceSettings.timeRegion.startOfWeek.label`,
    `workspaceSettings.timeRegion.startOfWeek.disabledHelper`,
    `workspaceSettings.timeRegion.fiscalYear.label`,
    `workspaceSettings.timeRegion.fiscalYear.disabledHelper`
  - `workspaceSettings.dangerZone.title`,
    `workspaceSettings.dangerZone.deleteDisabled.helper`,
    `workspaceSettings.dangerZone.deleteDisabled.button`
  - `workspaceSettings.errors.slugTaken`,
    `workspaceSettings.errors.slugInvalid`,
    `workspaceSettings.errors.slugReserved`,
    `workspaceSettings.errors.unknown`
- Accessibility audit:
  - Each section wrapped in `<section>` with `aria-labelledby` pointing at
    its heading element.
  - The `app.runsheet.events/` prefix is `aria-hidden="true"`; the slug input has a
    visible "Workspace URL" label plus a screen-reader-only suffix
    announcing the host.
  - Disabled controls expose `aria-disabled="true"` and `aria-describedby`
    referencing their helper copy.
  - Toasts use `role="status"` for success and `role="alert"` for errors.
  - Tab order: focus enters at the first editable field; Enter commits the
    focused editable Identity field when it has a valid changed value; Escape
    restores the focused field to its saved value when it has an unsaved draft.
  - Slug confirmation dialog uses the `@runsheet/ui` dialog primitive with
    focus trap and Escape-to-close (Escape = Cancel).
- Mobile polish: sections stack vertically; no sticky save footer renders;
  logo preview moves above its label on narrow screens.
- Visual polish: compare the final rendered page to
  `docs/designs/workspace/settings.png` and preserve the in-scope layout,
  density, spacing, typography, and disabled placeholder treatment.

## Non-scope

- Adding runtime locale switching — the spec is explicit that no runtime
  locale switching is introduced.
- Translations beyond the active locales currently in `packages/i18n`. Add
  English copy plus stubs for any other actively populated locale, matching
  existing precedent.
- Reusing or renaming `common.*` / `errors.*` keys.

## Implementation Notes

- Follow the existing `packages/i18n/` structure. If keys are placed in
  per-namespace files, add `workspace-settings.ts` (or equivalent) under the
  English locale and re-export from the index.
- Keep keys flat per section to match existing dashboard conventions.
- For copy that includes interpolation (e.g. "Manage the identity and
  regional preferences for {name}.") use the existing interpolation helper
  rather than string concatenation.
- Run the dashboard locally and tab through the form; confirm the disabled
  controls announce both their state and the reason via screen reader.
- Run the dashboard locally and compare the page against the workspace
  settings design reference. Document any intentional visual differences in
  the implementation handoff.

## Likely Files / Modules

- `packages/i18n/src/locales/en/workspace-settings.ts` (or per existing
  naming)
- `packages/i18n/src/locales/<other-locale>/workspace-settings.ts` (only if
  the locale already exists)
- `apps/dashboard/src/modules/workspaces/settings/components/*.tsx` — pass
  through any final string-key adjustments.

## Acceptance Criteria

- Every string rendered by the workspace settings page resolves through
  `@runsheet/i18n` under `workspaceSettings.*`, `common.*`, or `errors.*`.
- Each section is wrapped in `<section>` with `aria-labelledby` referencing
  its heading.
- The slug prefix is `aria-hidden="true"` and the input has a
  screen-reader-only host suffix.
- Disabled controls (Time & region, Danger zone button) expose
  `aria-disabled="true"` and `aria-describedby` referencing helper copy.
- No Save button or sticky save footer renders on desktop or mobile.
- Enter commits a valid changed focused Identity field; Escape restores an
  unsaved field draft; Escape inside the slug dialog cancels.
- In-scope visual details match `docs/designs/workspace/settings.png`.

## Test Expectations

- A11y is verified manually via the preview workflow (no React Testing Library; see [operating-manual.md §13](../../dev/operating-manual.md)). Task 08 only covers pure logic helpers.
- Visual fidelity is verified manually in the preview workflow against
  `docs/designs/workspace/settings.png`; screenshot-diff automation is out of
  scope, but design-match review is not optional.
- Run `pnpm typecheck` to ensure the i18n key types resolve.
- Run `pnpm --filter @runsheet/dashboard test` if any tests assert on key
  presence.

## Permission / Security Notes

- Backend authorization is mandatory; this task does not affect it.
- Frontend permission gating is convenience only; copy must not leak
  workspace identifiers, slugs, or other identifiers into log statements.
- Workspace isolation is enforced server-side regardless of UI text.

## Activity Logging Notes

- None. i18n changes do not affect activity log entries.

## Handoff Notes

- Task 08 references these keys in its assertions; do not rename keys after
  Task 08 begins.
