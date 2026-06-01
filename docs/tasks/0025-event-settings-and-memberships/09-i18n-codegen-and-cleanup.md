# 09. i18n, generated-artifact checks, and cleanup

## Spec Section

[0025 §UI Notes](../../specs/0025-event-settings-and-memberships.md),
§Rollout/Migration Notes.

## Objective

Add the required v2 copy, remove obsolete v1 modal/status copy and components
after they are unused, and verify generated artifacts are clean. I18n-only edits
do not require codegen; schema, GraphQL document, and route-file changes must run
codegen in the task where they are made.

## Context

The v1 page has modal date keys, remove-confirm copy, a status section, and
components that should disappear after the v2 composition lands.

## Dependencies

- Task 07.
- Task 08.

## Files Likely Affected

- `packages/i18n/src/locales/en/events.ts`
- `apps/dashboard/src/modules/events/components/event-dates-editor.tsx`
- `apps/dashboard/src/modules/events/components/event-date-form-dialog.tsx`
- `apps/dashboard/src/modules/events/components/event-archived-banner.tsx`, only
  if it is General-owned and no imports remain. Do not remove a shell-owned
  archived banner.
- `apps/dashboard/src/routeTree.gen.ts`, regenerated only if route files changed.
- `apps/dashboard/graphql-env.d.ts`, regenerated only if GraphQL documents or SDL
  changed.
- `apps/api/generated/*`, regenerated only if SDL changed.

## Concrete Implementation Steps

- Add copy for:
  - Event basics title/fields/helpers;
  - description/location labels and errors;
  - page-level Saved/Saving state;
  - quick-add tray/chips;
  - inline date row captions;
  - card banner error/warning/network states;
  - archived inline basics-card alert;
  - membership access/error copy changed by Task 08.
- Remove orphan copy for:
  - v1 date modal;
  - v1 date remove confirm if inline remove no longer uses a dialog;
  - v1 General Status block;
  - obsolete General page-owned standalone archived notice.
- Remove obsolete components once no imports remain:
  - `event-dates-editor.tsx`;
  - `event-date-form-dialog.tsx`;
  - `event-archived-banner.tsx`, only if it is General-owned and no imports
    remain.
- Run `rg` for stale component imports and stale i18n keys.
- Run `pnpm codegen:check` as a generated-artifact drift check if any prior task
  changed SDL, GraphQL documents, or TanStack route files. `pnpm codegen` should
  already have been run in the task that made the generating change.
- Never hand-edit generated files.

## Acceptance Criteria

- All UI strings used by the new General/Memberships surfaces exist.
- Obsolete v1 modal/status/banner keys are removed only after no code references
  them.
- Obsolete components are deleted only after no imports remain.
- Generated artifacts are updated through codegen when required, with no manual
  generated edits.
- No unrelated formatting or production-code cleanup is included.

## Testing Requirements

- Run `rg "event-dates-editor|event-date-form-dialog|removeConfirm|status.archivedNotice"`
  or equivalent targeted checks and inspect remaining matches.
- Run `pnpm codegen:check` if codegen ran or generated artifacts changed.
- Run `pnpm typecheck`.

## Risks / Edge Cases

- `event-archived-banner.tsx` is currently shell-owned; do not delete a
  shell-owned archived banner during 0025 cleanup.
- Route changes regenerate `routeTree.gen.ts`; do not edit it by hand.

## Permission Keys Touched

None.

## Activity Log Entries

None.

## Handoff Notes

This task is intentionally late so cleanup does not remove v1 components before
the v2 page is fully wired.
