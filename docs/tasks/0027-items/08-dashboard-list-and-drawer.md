# 08. Items settings split UI

Status: **complete** — the Settings → Items route now uses the split settings
layout from `docs/designs/event-settings-items/items.html`:
left searchable/filterable list, right inline Details/Rules panel, dirty
tracking, create/update/archive/restore, active-list reorder, and focused
dashboard helper coverage.

## Spec Section

[0027 §UI Notes](../../specs/0027-items.md), §Decisions Applied.

## Goal

Replace the old table + drawer implementation with the event Items settings
surface:

- Page route: `events/$eventSlug/settings/items`.
- Breadcrumbs: `Events / {event.name} / Settings / Items` from route data.
- Header: title/subtitle, usage pill (`8 of 20 used` in the design fixture),
  and `New item`.
- Left panel: search, Active/Archived/All filter, active/archived counts,
  design-style item rows, reorder, archive/restore row actions.
- Right panel: selected item header, status/category/assignment/date/limit
  metadata, Details/Rules tabs, editable Details form, and action bar.

## Implemented Behavior

- The page queries `Event.items(filter: { includeArchived: true })` and filters
  active/archived/all plus search client-side.
- The first active item is selected by default. The app seed fixture lands on
  `VIP Wristband` for local QA.
- Details edits name, category, color, icon, and description.
- Dirty tracking changes the action-bar state from `No unsaved changes` to
  `Unsaved changes`, enables Cancel, and enables Save changes.
- Cancel resets edits to the selected item. Save writes through `updateItem`.
- New item enters create mode with Access, purple, wristband, attendee scope,
  all dates, and unlimited limits, then writes through `createItem`.
- Archive/restore use the existing item mutations.
- Rules tab currently shows a compact placeholder. Full Rules editing and
  enforcement remain future work.

## Data / API Notes

- Item categories now include `EQUIPMENT`.
- `Item`, `CreateItemInput`, `UpdateItemInput`, and nested event setup input
  include:
  - `assignmentScope`: `ATTENDEES`, `ORDERS`, `ATTENDEES_AND_ORDERS`,
    `OPERATIONAL`.
  - `quantityLimitMode`: `UNLIMITED`, `TOTAL`, `PER_DATE`.
- `quantityLimit` remains the total-limit value. `PER_DATE` is display/rules
  metadata only in this slice; numeric per-date limits are a known TODO.
- Assignment/allocation/issuing enforcement is not implemented by this UI
  refresh.

## Key Files

- `apps/dashboard/src/modules/items/components/item-list-page.tsx`
- `apps/dashboard/src/modules/items/components/items-list-panel.tsx`
- `apps/dashboard/src/modules/items/components/item-detail-panel.tsx`
- `apps/dashboard/src/modules/items/components/item-details-form.tsx`
- `apps/dashboard/src/modules/items/lib/item-settings-model.ts`
- `apps/api/src/modules/seed-data/app/items.ts`

## Validation Performed

- `pnpm db:generate`
- `pnpm codegen`
- `pnpm --filter @runsheet/dashboard test -- src/modules/items src/components/shell/route-shell.test.ts`
- Additional final verification is recorded in the implementation handoff.
