# 08. Events index and placeholder pages

## Status

active / not fully implemented

## Goal

Implement `/:workspaceSlug/events` as the first workspace-scoped dashboard page
and replace placeholder workspace child routes with useful unfinished states.

The implementation should use the current API surface, and it should explicitly
close any small API gaps that prevent the event list from matching the design.

## Current code baseline

Implemented already:

- The API exposes `events(workspaceSlug:, filter:, sort:, first:, after:)`.
- `EventsFilter` supports `status`, `scheduleState`, and `search`.
- `EventsSort` supports `DATE` and `UPDATED`.
- The events resolver already derives `scheduleState` from event dates.
- The API exposes `event(id:)` and `eventDates(eventId:)`.
- Event date DataLoader infrastructure already exists in the API.
- The dashboard route files exist under
  `apps/dashboard/src/routes/_app/$workspaceSlug/`.

Still missing:

- `events/index.tsx` is a placeholder.
- `events/$eventId.tsx` is a placeholder.
- `members.tsx`, `settings.tsx`, and `$` catch-all are placeholders.
- The dashboard has no events GraphQL document or events module.
- Current `Event` SDL does not expose nested event dates. The design's Date
  column cannot be implemented cleanly from `events(...)` without either:
  - adding `Event.dates: [EventDate!]!` backed by the existing loader, or
  - deliberately omitting the Date column for MVP.
- Current `Event` SDL does not expose attendee counts. The design's Attendees
  column should be omitted or rendered as a clear placeholder until the
  attendee domain exists.
- `Event.image` is a 0004 integration point and is not available yet.

## Design guidance

Use `docs/designs/events/event-list.png`,
`event-list.loading.png`, `event-list.empty.png`, and
`event-list.no-results.png` as the target interaction and layout references.

Adapt the design to the current product surface:

- No real event image until 0004. Use `ImagePlaceholder` from `@runsheet/ui`.
- No attendee count until that domain exists. Prefer omitting the column over
  showing misleading values.
- Date display requires either nested `Event.dates` or a documented MVP
  omission. Adding `Event.dates` is preferred because the API already has the
  table, repository, query, and loader.
- Do not implement event create/edit in this task.

### Events index design contract

- Header:
  - title "Events"
  - short subtitle matching the operational dashboard tone
  - no working create/edit action unless that route exists; an unfinished CTA
    must lead only to a clear unfinished state
- Toolbar:
  - search input with stable width and mobile wrapping
  - status/schedule tabs: All, Draft, Upcoming, Active, Past, Archived
  - no per-tab counts until a real facet/count API exists
- Table/list:
  - Event column with deterministic placeholder media or initials
  - Date column only if `Event.dates` is added or a documented MVP alternative
    is chosen
  - Location, Status, and Updated columns when available
  - no fake attendee counts
  - rows link to `/:workspaceSlug/events/:eventId`
- Loading state:
  - header and toolbar remain visible
  - table/list body shows skeleton rows
- Empty state:
  - used when the workspace has no events and no active filter/search
  - copy should guide the user without promising event creation if create is
    not implemented
- No-results state:
  - used when search/filter returns no rows
  - actions clear search and reset filters
- Error state:
  - inline alert with retry

## Implementation notes

### API prerequisite for date display

If the Date column remains in scope, add a small GraphQL field instead of
issuing per-row client queries:

- Add `dates: [EventDate!]!` to `type Event`.
- Resolve it in `apps/api/src/modules/events/fields.ts` using
  `ctx.loaders.eventDatesByEventId`.
- Map with the existing event-date mapper.
- Run `pnpm codegen`.
- Add or update API tests around the events query/date field if behavior is not
  already covered.

If the team chooses to omit the Date column from 0002, record that decision in
this task and keep the dashboard table limited to fields currently exposed by
`Event`.

### Dashboard implementation

- Add `apps/dashboard/src/graphql/queries/events.ts`.
- Add `apps/dashboard/src/modules/events/api/use-events.ts`.
- Use `workspaceSlug` from the workspace boundary. Do not re-resolve the
  workspace in the events page.
- Validate URL search params in the route:
  - `view=all|draft|upcoming|active|past|archived`
  - `search=<string>`
  - `sort=date|updated`
  - `dir=asc|desc`
- Invalid search params should fall back to defaults instead of throwing.
- Extract pure helpers for search-param parsing and GraphQL filter/sort
  building.
- Fetch a first page with a practical limit, such as `first: 25` or
  `first: 100`. Pick one and keep it documented in code.
- Render loading, empty, no-results, error, and loaded states.
- Use typed TanStack links for rows and tabs.
- Keep event create/edit controls out of scope. If a Create event button is
  shown to match the design, it must route only to a clear unfinished state and
  must not imply that creation works.

## Filter and sort mapping

- `view=all` -> no `status` or `scheduleState` filter.
- `view=draft` -> `{ status: "DRAFT" }`.
- `view=upcoming` -> `{ scheduleState: "UPCOMING" }`.
- `view=active` -> `{ scheduleState: "CURRENT" }`.
- `view=past` -> `{ scheduleState: "PAST" }`.
- `view=archived` -> `{ status: "ARCHIVED" }`.
- Never send both `status` and `scheduleState`.
- Add `search` to the filter only when it is non-empty after trimming.
- `sort=date` maps to `{ field: "DATE", direction }`.
- `sort=updated` maps to `{ field: "UPDATED", direction }`.

## Placeholder pages

Replace placeholders with useful states for:

- `/:workspaceSlug/events/:eventId`
- `/:workspaceSlug/members`
- `/:workspaceSlug/settings`
- `/:workspaceSlug/*`

Each page should render inside the workspace shell, use localized copy, and
avoid disabled controls for future behavior.

## Likely files touched

- `apps/api/schema/event.schema.graphql` if adding `Event.dates`
- `apps/api/src/modules/events/fields.ts` if adding `Event.dates`
- `apps/api/generated/schema.graphql`
- `apps/api/generated/resolvers.ts`
- `apps/api/generated/type-defs.ts`
- `apps/dashboard/graphql-env.d.ts`
- `apps/dashboard/src/routes/_app/$workspaceSlug/events/index.tsx`
- `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventId.tsx`
- `apps/dashboard/src/routes/_app/$workspaceSlug/members.tsx`
- `apps/dashboard/src/routes/_app/$workspaceSlug/settings.tsx`
- `apps/dashboard/src/routes/_app/$workspaceSlug/$.tsx`
- `apps/dashboard/src/graphql/queries/events.ts`
- `apps/dashboard/src/modules/events/api/use-events.ts`
- `apps/dashboard/src/modules/events/components/events-table.tsx`
- `apps/dashboard/src/modules/events/components/events-empty-state.tsx`
- `apps/dashboard/src/modules/events/lib/event-list-search.ts`
- `packages/i18n/src/locales/en.ts`

## Acceptance criteria

- `/:workspaceSlug/events` queries the existing `events` connection.
- The route validates and normalizes search params.
- The event list supports the agreed MVP filters and sort controls.
- Loading, empty, no-results, error, and loaded states render with localized
  copy.
- Event rows link to `/:workspaceSlug/events/:eventId`.
- Date display is either implemented through a nested `Event.dates` field or
  explicitly omitted with this task updated to say so.
- Attendee count is not faked.
- Event image areas use deterministic placeholders until 0004.
- Event detail, members, settings, and catch-all routes render useful
  unfinished states inside the shell.
- No event create/edit mutation or form is added.

## Test requirements

- Add pure helper tests for URL search parsing and GraphQL filter/sort mapping.
- If adding `Event.dates`, add or update focused API tests for the field.
- Run:
  - `pnpm codegen`
  - `pnpm --filter @runsheet/api test`
  - `pnpm --filter @runsheet/dashboard typecheck`
  - `pnpm --filter @runsheet/dashboard test`

## Out of scope

- Event create/edit UI.
- Attendee management or attendee counts.
- Image uploads/media previews. See spec 0004.
- Pagination UI beyond the first page.
