# 08. i18n and accessibility for the workspace activity feed

## Goal

Add the `workspaceActivity.*` i18n namespace and finish the
accessibility checks per
[0013 §UI Notes — Accessibility](../../specs/0013-workspace-activity-feed.md).

## Dependencies

- Tasks 06, 07.

## Scope

- Add `packages/i18n/src/locales/en/workspaceActivity.ts` with the
  documented keys (title, subtitle, filter labels and placeholders,
  empty state, "Clear filters", "Load more", "Include event activity"
  toggle helper).
- Register the namespace in
  `packages/i18n/src/locales/en/index.ts`.
- Accessibility:
  - Each row has an accessible name composed of action + actor +
    timestamp.
  - Timestamps use `<time datetime="...">`.
  - Filter chips have accessible labels.
  - Toast roles per outcome.
- Verify keyboard: `/` focuses the type combobox; Enter / Space on a
  focused row navigates.

## Non-scope

- Backend changes.

## Likely Files / Modules

- `packages/i18n/src/locales/en/workspaceActivity.ts` (new)
- `packages/i18n/src/locales/en/index.ts`
- Dashboard components from tasks 06 + 07.

## Acceptance Criteria

- Every documented key is consumed.
- Manual accessibility audit passes.

## Test Expectations

- The new translation file is exercised by the existing i18n smoke
  test.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Tasks 09 + 10 cover backend + dashboard tests.
