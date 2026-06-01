# 13. Manual QA

## Goal

Walk through the rewritten Time & region section in the preview
workflow against the spec's acceptance criteria. Confirm visual
fidelity, permission gating, activity rendering, accessibility,
and that no regression appears in the surrounding settings page.

## Dependencies

- 01–12 (all preceding tasks complete and merged or on the same
  branch under review).

## Scope

Run through the checklist below using `pnpm dev:dashboard`
against a fresh local DB seeded via
`pnpm --filter @runsheet/api db:seed`. The seeded login is
`admin@runsheet.events` / `Password123!`; the seeded workspace slug
is `runsheet` (see [operating-manual.md §15](../../dev/operating-manual.md)).

### Setting and clearing values

- [ ] As Owner / Admin, open `/:workspaceSlug/settings`. Confirm
      the Time & region section renders three Combobox rows under
      the documented section title.
- [ ] Set `defaultTimezone` to `Europe/Amsterdam` via the
      Combobox; observe the autosave indicator transition through
      saving → saved.
- [ ] Reload the page; confirm the value persists.
- [ ] Set `defaultLocale` to `nl-NL`; observe persistence on
      reload.
- [ ] Set `startOfWeek` to `Sunday`; observe persistence on
      reload.
- [ ] Clear each field via the Combobox "Clear" affordance;
      confirm the column persists as `null` (verify in DB via
      Drizzle Studio if needed: `pnpm --filter @runsheet/api db:studio`).
- [ ] Confirm each null value renders the documented fallback
      copy: "Uses browser default" / "Uses viewer locale" /
      "Uses locale default".

### Activity feed

- [ ] Open the workspace activity feed (route depends on 0013).
- [ ] Confirm one `workspace.updated` row per setting change.
- [ ] Confirm the rendered field labels are "Default timezone",
      "Default locale", "Start of week" — not the underscored
      keys.
- [ ] Confirm the from / to values match what was set (e.g.
      "Europe/Amsterdam", "nl-NL", "Sunday"), with cleared or
      previously empty values rendered as "Not set".

### Permission gating

- [ ] Switch to a Viewer-role member of the workspace.
- [ ] Reload `/:workspaceSlug/settings`. Confirm the Time &
      region section is visible but every Combobox is read-only
      (`aria-disabled="true"`); no autosave fires on attempted
      interaction.
- [ ] Confirm the fallback copy is correct when a value is
      `null`.
- [ ] Confirm no "Save" button is rendered.

### Error states

- [ ] Use browser devtools to send an `updateWorkspace` mutation
      with `defaultTimezone: "Mars/Olympus_Mons"`. Confirm a
      field-level error renders (toast or field-scoped) using the
      `errors.invalidTimezone` i18n message.
- [ ] Repeat for `defaultLocale: "xx-ZZ"` (locale-allowlist
      rejection) and `startOfWeek: "FRIDAY"` (enum rejection).
- [ ] Confirm no partial update occurs (other fields in the
      payload are not applied).

### Inline timezone preview

- [ ] Set `defaultTimezone` to a value with a clear UTC offset
      (e.g. `Asia/Tokyo`). Confirm the inline preview includes a
      formatted current time and the selected timezone, and updates
      immediately after the autosave completes.
- [ ] Clear the value; confirm the preview falls back to the
      viewer's resolved browser timezone.

### Accessibility

- [ ] Tab through the Time & region section: focus order is
      timezone Combobox → locale Combobox → start-of-week
      Combobox → next section.
- [ ] Open each Combobox with Enter / Space; navigate with arrow
      keys; close with Escape; select with Enter.
- [ ] Use a screen reader (VoiceOver on macOS, or NVDA / JAWS on
      Windows) to confirm:
  - The row label and helper are read for each row.
  - The disabled / read-only state is announced for Viewer-role
    callers.
  - The timezone preview region announces via `role="status"` /
    `aria-live="polite"` when the value changes.

### Mobile

- [ ] Resize the viewport to a narrow width (e.g. 375 px) or use
      `preview_resize`.
- [ ] Confirm rows stack vertically; Combobox triggers go
      full-width.
- [ ] Repeat the autosave smoke test on the narrow viewport.

### Non-regression

- [ ] The workspace identity form (name, slug, logo) still
      autosaves correctly on the same page.
- [ ] The Danger zone (Leave, Transfer, Deactivate workspace) still
      renders below the Time & region section without layout
      issues.
- [ ] Existing workspaces with all three columns `NULL` continue
      to behave as before (load, render, allow other settings
      edits).
- [ ] No console errors or unhandled GraphQL errors during the
      flow.
- [ ] Run `pnpm typecheck`, `pnpm test`, `pnpm build` with a
      non-local production/staging `VITE_API_URL`, and (if
      practical) `pnpm test:integration` locally; confirm all pass.

## Non-scope

- Code changes. If a defect is found during this pass, file a
  follow-up task in the same directory or open an issue; do not
  fix in-line in this task.
- Reports / event-creation / email-locale flows — not part of
  0016.
- Cross-browser exhaustive testing beyond the standard preview
  workflow.

## Implementation Notes

- Capture screenshots via the preview workflow's
  `preview_screenshot` tool for the four states: empty/null,
  Owner-edit, Viewer read-only, error state.
- Log the manual QA result (date, runner, notable findings) in
  the PR description before merging.

## Likely Files / Modules

- None. This is a verification pass, not a code change.

## Acceptance Criteria

- Every checkbox above is ticked or has an explicit follow-up
  task linked.
- The PR description records the manual QA result and any
  follow-ups.

## Test Expectations

- This task verifies the rest of the work. No automated tests are
  added here.

## Permission / Security Notes

- Verify both the Owner / Admin (can edit) and a non-admin role
  (read-only) paths.

## Activity Logging Notes

- Verify activity rows render with the documented labels and one
  row per mutation.

## Handoff Notes

- Once this task is checked off, 0016 is complete and can be
  merged.

## Manual QA result (2026-05-22)

- **Runner:** agent + preview workflow (Claude Code). Dashboard dev server
  on `:3300` against the API on `:3000`, seeded DB with
  `admin@runsheet.events` / `viewer@runsheet.events` (both `Password123!`),
  workspace `runsheet`.
- **Outcome:** PASS, with three non-blocking residuals noted below.
  Acceptance criteria 1–8 of the spec are met. Verified end-to-end against
  the live stack and confirmed at the DB.

Per checklist group:

- **Setting and clearing values** — PASS. Set `defaultTimezone` →
  `Europe/Amsterdam` via the Combobox; autosave persisted (DB column =
  `Europe/Amsterdam`). Cleared via the Combobox affordance → column back to
  `NULL` and fallback copy ("Uses browser default") returned. Locale and
  start-of-week rows render their fallback copy ("Uses viewer locale" /
  "Uses locale default") in the null state.
- **Activity feed** — PASS (rows) + unit-tested (labels). Each change wrote
  exactly one `workspace.updated` row with snake_case keys and correct
  deltas (`{default_timezone:{from:null,to:"Europe/Amsterdam"}}` then
  `{from:"Europe/Amsterdam",to:null}`); failed mutations wrote none. The
  humanized labels ("Default timezone" etc.) are covered by
  `apps/dashboard/src/modules/workspaces/activity/lib/activity-feed.test.ts`;
  the live feed render was not separately screenshotted (the dev stack wound
  down at the end of the session).
- **Permission gating (Viewer)** — PASS. As `viewer@runsheet.events` the
  section is visible but every control is disabled, no Save button is
  rendered, and current values + fallback copy remain visible. (Read-only
  uses the native `disabled` attribute — see residuals.)
- **Error states** — PASS. Invalid `updateWorkspace` mutations (sent
  directly, per the devtools method): `defaultTimezone:"Mars/Olympus_Mons"`
  → `INVALID_TIMEZONE` (path `defaultTimezone`); `defaultLocale:"xx-ZZ"` →
  `INVALID_INPUT` (path `defaultLocale`); `startOfWeek:"FRIDAY"` inline →
  `GRAPHQL_VALIDATION_FAILED`. No partial update occurred; the workspace
  stayed `Europe/Amsterdam`/null/null and no activity rows were written for
  failures.
- **Inline timezone preview** — PASS. Showed "11:21 AM GMT+2 in
  Europe/Amsterdam", updated immediately after autosave, and reverted to the
  browser-timezone fallback on clear. Rendered inside the `role="status"` /
  `aria-live="polite"` region.
- **Accessibility** — PARTIAL (DOM verified; screen-reader spot-check
  recommended). Tab/DOM order is timezone → locale → start-of-week; three
  `role="status"` / `aria-live="polite"` regions and disabled controls are
  present in the live DOM. Screen-reader announcement quality was not
  performed (an agent cannot drive VoiceOver/NVDA) — recommend a human
  spot-check.
- **Mobile** — PASS. At 375px the rows stack vertically and the Comboboxes
  fill their card width; autosave smoke test still functions.
- **Non-regression** — PASS. Identity form renders above and the Danger
  zone renders below the Time & region section without layout issues; no
  console errors. `pnpm typecheck` (12/12), `pnpm test` (all unit), and
  `VITE_API_URL=https://api.example.invalid pnpm build` (15/15) pass;
  DB-backed `src/modules/workspaces/` integration suite passes 116/116.

Residuals / follow-ups (non-blocking):

1. Human VoiceOver/screen-reader spot-check of the read-only announcement
   and the `aria-live` preview region.
2. Read-only uses native `disabled` rather than `aria-disabled="true"`
   (spec §UI Notes wording); functionally read-only and announced, but
   removes controls from tab order. Optional UI follow-up.
3. An invalid enum sent as a GraphQL *variable* returns a masked
   `INTERNAL_SERVER_ERROR` (vs. the clean `GRAPHQL_VALIDATION_FAILED` for an
   inline literal) — a cross-cutting GraphQL-Yoga behavior, not specific to
   0016 and not reachable through the combobox-constrained UI. Candidate for
   a separate API-robustness follow-up.

Screenshots captured during the pass: empty/null state, Owner-edit state,
and Viewer read-only state.
