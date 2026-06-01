# 01. Amend existing docs

## Goal

Update existing canonical docs to (a) promote workspace-level
`default_timezone`, `default_locale`, and `start_of_week` out of
"Optional future fields", (b) replace 0005's "Time & region renders
disabled placeholders" framing with a pointer to 0016, (c) qualify
0001's Non-Goals so the three new nullable columns are permitted, and
(d) record the forward contract for future event-creation prefill.
Docs only; no code.

## Dependencies

- 0016 spec approved.

## Scope

- Amend [`docs/specs/0001-core-foundation.md`](../../specs/0001-core-foundation.md)
  §Non-Goals:
  - Qualify any line that excludes workspace-level
    timezone/locale/preferences so the three nullable columns
    introduced by 0016 are permitted. Mirror the qualification
    pattern that 0015 used for workspace status/disabling.
- Amend [`docs/specs/0005-workspace-settings.md`](../../specs/0005-workspace-settings.md):
  - §Decisions Applied — replace "Time & region section renders
    disabled placeholders. The Time & region section header is shown
    for future-proofing, but every field is disabled with explanatory
    copy. No `workspaces.default_timezone` column or other Time &
    region columns are introduced." with a sentence pointing at 0016:
    "Time & region section becomes interactive per
    [0016-workspace-default-preferences.md](0016-workspace-default-preferences.md);
    fields are persisted on `workspaces` and exposed through the
    existing `updateWorkspace` mutation."
  - §Non-Goals / Out of Scope — remove the "Default workspace
    timezone" and "Start of week" bullets (now in scope via 0016).
    Leave "First month of fiscal year" deferred.
  - §Open Questions — remove the "Workspace default timezone" and
    "Start of week and fiscal year" bullets. Add a one-line
    "Resolved via [0016](0016-workspace-default-preferences.md)"
    pointer, matching the 0014 / 0015 amendment style.
  - §UI Notes → Time & region — replace "All fields render as
    disabled placeholders with `aria-disabled="true"` and explanatory
    helper text. No save target." with a sentence pointing at 0016
    for the interactive behavior. Preserve the section name
    "Time & region".
  - §Design References — update the "Time & region remains a
    disabled placeholder" sentence in the design-references paragraph
    to reflect that the section is now interactive per 0016.
- Amend [`docs/domains/workspaces.md`](../../domains/workspaces.md):
  - §Workspace Record — promote `Default locale` and `Default
    timezone` out of "Optional future fields" into the main suggested
    fields list, and add `Start of week`. Add a short sentence:
    "These defaults are workspace pre-fill values. `events.timezone`
    remains authoritative for any saved event."
  - §Workspace Settings — reconcile the existing examples list with
    §Workspace Record so `Default locale`, `Default timezone`, and
    `Start of week` all appear consistently in both sections.
  - §Workspace Update — add "Update default timezone / locale /
    start of week" to the examples list.
- Amend [`docs/domains/activity.md`](../../domains/activity.md):
  - §Workspace Activity catalog — add a single-line note under
    `workspace.updated` that field-delta metadata may include the
    snake_case keys `default_timezone`, `default_locale`, and
    `start_of_week`, matching the existing `logo_file_id` precedent.
- Amend [`docs/domains/events.md`](../../domains/events.md):
  - §Creating an Event — append one sentence to the existing block:
    "When a workspace `default_timezone` exists, the future
    new-event form pre-fills it. The saved value on the event row is
    authoritative once persisted." This records the forward contract
    from 0016 §Decisions Applied D3 without changing event-domain
    invariants.

## Non-scope

- Code changes.
- `docs/domains/users-roles-and-permissions.md` (user-level Locale /
  Timezone remain "Optional future fields"; no edit here).
- `docs/domains/reports.md` (no current consumption of workspace
  defaults; premature).
- `docs/product/glossary.md` (workspace field names follow the
  `logo_file_id` precedent of staying in domain docs).

## Implementation Notes

- Keep each amendment minimal: a single sentence or a single
  inserted line where possible.
- Where 0014 / 0015 amended 0005 with "resolved via" pointers, mirror
  the exact wording style to keep the doc set consistent.
- The 0001 Non-Goals amendment should look like the 0015 amendment
  to that same section (a qualifying clause, not a deletion).

## Likely Files / Modules

- `docs/specs/0001-core-foundation.md`
- `docs/specs/0005-workspace-settings.md`
- `docs/domains/workspaces.md`
- `docs/domains/activity.md`
- `docs/domains/events.md`

## Acceptance Criteria

- 0001 Non-Goals no longer reads as a blanket exclusion of
  workspace preferences/timezone.
- 0005 no longer describes the Time & region section as a disabled
  placeholder; the relevant Open Questions are resolved with a
  pointer to 0016.
- `docs/domains/workspaces.md` Workspace Record and Workspace
  Settings lists agree and include `Default timezone`, `Default
  locale`, and `Start of week` as current fields.
- `docs/domains/activity.md` documents the three new snake_case
  field-delta keys under `workspace.updated`.
- `docs/domains/events.md` records the future-event-creation
  prefill contract without changing event invariants.
- No edits to `users-roles-and-permissions.md`, `reports.md`, or
  `glossary.md`.

## Test Expectations

- None.

## Permission / Security Notes

- N/A (docs only).

## Activity Logging Notes

- N/A in this task. Activity wiring lives in tasks 06 and 07.

## Handoff Notes

- Tasks 02–07 implement the backend; 08–12 implement the dashboard;
  13 runs manual QA.
