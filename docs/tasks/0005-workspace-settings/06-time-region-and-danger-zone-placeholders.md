# 06. Time & region and Danger zone placeholders

## Goal

Render the Time & region section and the Danger zone section as disabled
placeholders, matching the spec's non-goals. Neither section fires a network
mutation; both sections render explanatory copy and are announced as disabled
to assistive technology. The disabled placeholder treatment must visually
match [docs/designs/workspace/settings.png](../../designs/workspace/settings.png)
for the in-scope controls.

## Context

[0005-workspace-settings.md §Non-Goals / Out of Scope](../../specs/0005-workspace-settings.md)
explicitly defers Default workspace timezone, Start of week, Fiscal year, and
Delete workspace. The page nonetheless renders the Time & region header and
the Danger zone card to communicate intent and to set up future work:
[`workspaces.md §Workspace Record`](../../domains/workspaces.md) lists
"Default locale" and "Default timezone" as optional future fields, and
[`workspaces.md §Workspace Deactivation`](../../domains/workspaces.md)
mentions future deactivation. None of those fields exist today.

## Dependencies

- 01 settings-layout (index child exists).
- Independent of 02–05 — this task is purely presentational placeholders.

## Scope

- Render the Time & region section beneath the Identity section:
  - Section header with copy explaining that time and region preferences
    move to the event level today.
  - Disabled placeholder controls for Default timezone, Start of week, and
    First month of fiscal year. Each control renders `aria-disabled="true"`
    and an explanatory helper tooltip describing why the control is not
    interactive.
  - No save target; the form has no Save button in this section.
- Render the Danger zone section beneath Time & region:
  - Red-accented card consistent with the existing destructive surface
    primitives from `@runsheet/ui`.
  - Helper copy: "Workspace deletion is not yet available." keyed under
    `workspaceSettings.dangerZone.deleteDisabled.helper`.
  - Disabled `Delete workspace…` button with `aria-disabled="true"` and no
    click handler that mutates state. The button must not open a dialog and
    must not fire a network call.

## Non-scope

- Introducing any column on `workspaces` for timezone, start-of-week, or
  fiscal year. The spec is explicit that no new schema is added.
- Implementing workspace deactivation, deletion, or any destructive backend
  flow. That work is deferred to a future spec and the Danger zone copy
  reflects that.
- The Identity section, slug confirmation, or logo flow — owned by Tasks
  03–05.
- Reviews of which event-level timezone fields exist; this section never
  reads or writes them.

## Implementation Notes

- Time & region fields render as disabled inputs/selects with helper copy
  using the standard helper-text component from `@runsheet/ui`.
- The Danger zone button is rendered through the standard destructive
  button variant but with `disabled` and `aria-disabled="true"`. Bind no
  click handler that mutates state — a no-op handler that re-asserts the
  helper tooltip is acceptable but optional.
- Helper tooltips are associated with the disabled controls via
  `aria-describedby` so assistive technology announces both the disabled
  state and the reason.
- Locale strings live under `workspaceSettings.timeRegion.*` and
  `workspaceSettings.dangerZone.*` and are populated by Task 07.
- The Time & region section keeps the section header even though every
  field is disabled; this is the spec's intent.
- Match the design reference for section spacing, disabled field density, red
  Danger zone accenting, and button hierarchy. If an in-scope visual differs
  from the design, document the reason in the handoff.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/settings/components/time-region-section.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/settings/components/danger-zone-section.tsx`
  (new)
- `apps/dashboard/src/routes/_app/$workspaceSlug/settings/index.tsx` (wire
  both sections beneath the Identity section)

## Acceptance Criteria

- The Time & region section renders the section header and three disabled
  controls (timezone, start-of-week, fiscal year). All three controls expose
  `aria-disabled="true"` and a helper tooltip associated via
  `aria-describedby`.
- The Danger zone section renders a red-accented card with the
  "Workspace deletion is not yet available." helper copy and a disabled
  `Delete workspace…` button.
- The Danger zone button never opens a dialog or fires a network call.
- No new GraphQL operations and no new permission checks are introduced.
- The placeholder copy uses i18n keys under `workspaceSettings.timeRegion.*`
  and `workspaceSettings.dangerZone.*`.
- Time & region and Danger zone visually match the workspace settings design
  reference for the in-scope disabled placeholder states.

## Test Expectations

Per [operating-manual.md §13](../../dev/operating-manual.md) and
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), dashboard
tests are Vitest `*.test.ts` only. This task contributes no pure logic
worth unit-testing — the entire surface is presentational placeholders —
and destructive-safety verification happens in the preview workflow.

- **Manual preview check (destructive safety — covered by Task 08)**:
  the "Delete workspace…" button is `aria-disabled="true"` and clicking
  it (mouse + keyboard) fires no mutation, opens no dialog, and shows
  no toast. Verified in the preview workflow, not via an automated
  component test.
- **Manual verification (preview workflow)**: Time & region controls
  expose `aria-disabled="true"` and announce the helper copy via
  `aria-describedby`; compare both sections to the design reference.
- Visual accessibility check: each disabled control announces the helper
  copy via `aria-describedby` when activated by a screen reader.
- Run `pnpm --filter @runsheet/dashboard typecheck` and existing dashboard
  test command.

## Permission / Security Notes

- Backend authorization is mandatory but moot in this task: there is no
  data write.
- Workspace isolation is enforced server-side regardless of UI state.
- Frontend permission gating: the Danger zone control remains disabled even
  for viewers with `workspace.update` because workspace deletion is not yet
  available — this is a product decision, not a permission gate. Add a code
  comment on the disabled button citing the spec section so future readers
  understand the intent.
- Permission checks fail closed everywhere else.

## Activity Logging Notes

- None. No mutations fire from this task.

## Handoff Notes

- Task 07 populates the locale strings.
- Task 08 verifies the disabled state via tests.
- A future workspace deletion spec will replace this Danger zone placeholder
  with a real flow; no rework is required here today.
