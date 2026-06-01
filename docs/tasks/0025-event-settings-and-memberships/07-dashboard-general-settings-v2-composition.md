# 07. Dashboard General settings v2 composition

## Spec Section

[0025 §Goals](../../specs/0025-event-settings-and-memberships.md),
§UI Notes, §Failure States, §State Transitions.

## Objective

Replace the v1 Settings → General page with the create-event-aligned v2 layout
and wire all commit behavior for existing event settings.

## Context

The current page uses `SettingsPanel`, a standalone archived notice, a read-only
Status block, and modal date editing. The v2 page should show only Event basics
and Dates cards, with inline autosave and inline date rows.

## Dependencies

- Task 04.
- Task 05.
- Task 06.

## Files Likely Affected

- `apps/dashboard/src/modules/events/components/event-general-settings-page.tsx`
- `apps/dashboard/src/modules/events/components/event-basics-settings-form.tsx`
  (new)
- `apps/dashboard/src/modules/events/hooks/use-event-settings-form.ts`
- `apps/dashboard/src/modules/events/components/event-dates-editor.tsx`
  (removed in Task 09 after unused)
- `apps/dashboard/src/modules/events/components/event-date-form-dialog.tsx`
  (removed in Task 09 after unused)
- `apps/dashboard/src/modules/events/components/event-archived-banner.tsx`, only
  if it is still imported by the General page rather than the 0024 shell.
- `packages/i18n/src/locales/en/events.ts`

## Concrete Implementation Steps

- Add `EventBasicsSettingsForm` as the settings-specific wrapper around
  `EventBasicsSection` and `EventDateRangesSection`.
- In `EventGeneralSettingsPage`, render the v2 page head with a single
  page-level `Saved` / `Saving...` tag driven by field autosave and date state.
- Remove the v1 Status block from the General page. Status remains in the shell
  header.
- Replace only the General page-owned standalone archived notice with an inline
  `AlertMessage` at the top of the Event basics card. Do not remove the 0024
  shell-level archived banner; shell archived status remains 0024-owned.
- Wire basics fields:
  - image via existing `EventImageControl`;
  - name autosave on blur/Enter;
  - slug autosave through existing confirmation dialog;
  - description/location autosave on blur/Enter;
  - timezone autosave on selection.
- Wire date rows:
  - quick-add chips create client-only draft rows;
  - draft rows call `createEventDate` only after required timestamps validate and
    no overlap/duplicate blocking validation remains;
  - saved rows call `updateEventDate` on blur/toggle;
  - duplicate creates a draft copy without id;
  - remove calls `removeEventDate` only for allowed persisted rows;
  - inline errors and card banners reflect helper/server/network state.
- Enforce read-only UI when lacking `canEditEventSettings` or when archived:
  basics inputs read-only/disabled; chip tray, duplicate, and remove hidden;
  Show day toggle inspectable but not toggleable.
- Keep Memberships sub-page unchanged in this task.

## Acceptance Criteria

- General page contains Event basics and Dates only.
- No Guestlists, Items, Create button footer, v1 Status block, or General-owned
  standalone archived notice appears. A shell-level 0024 archived banner may
  remain.
- Image, name, slug, description, location, timezone, and dates all use the
  existing backend operations and show appropriate inline/persistent state.
- Page-level save tag reflects active saves across basics and date rows.
- Page-level save tag uses date pending-count state and does not show Saved while
  any field or row mutation is still in flight.
- Invalid draft rows never reach the server.
- Mutation failures keep user-entered values visible for retry.
- Members-only managers and users missing either General edit key see a read-only
  General page.
- Archived events show the inline basics-card alert and disable General edits.

## Testing Requirements

- Covered primarily by helper tests and manual QA.
- Run `pnpm typecheck`.
- Run targeted dashboard helper tests after composition.

## Risks / Edge Cases

- Slug change navigates to the new slug; pending date refreshes from the old slug
  must not overwrite state.
- Duplicate row overlap should not create an immediate server-error loop.
- Dirty saved rows with failed updates should remain visibly dirty without
  pretending the page is saved.

## Permission Keys Touched

- UI affordance: `event.settings.manage + event.update`.
- Backend authority: approved Task 00/01 dual-key enforcement.

## Activity Log Entries

Existing backend activity only:

- `event.updated`
- `event.image_added`
- `event.image_changed`
- `event.image_removed`
- `event.date_created`
- `event.date_updated`
- `event.date_removed`

## Handoff Notes

After this task, Task 09 can remove the unused modal editor components and stale
i18n keys.
