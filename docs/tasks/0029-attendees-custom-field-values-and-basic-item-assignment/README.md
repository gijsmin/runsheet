# 0029 Attendees, Custom Field Values and Basic Item Assignment Tasks

## Spec

[docs/specs/0029-attendees-custom-field-values-and-basic-item-assignment.md](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md)
— Status: **draft**.

> **Planning note.** Spec `0029` is still `draft` and lists open questions, so the
> entries below are framed as **assumptions + recommended defaults to confirm**,
> not resolved decisions. Task 01 captures them. The spec `draft → approved`
> promotion and any domain-doc alignment are a **separate, human-approved step**
> handled outside this task plan; no `## Approval Record` block is added here yet.

## Overview

Spec 0029 introduces the attendee record and its directly-owned sub-records, plus a
foundation-only assigned-items table, across the database, API, and dashboard:

- Three new enums (`attendee_status`, `attendee_source`, `assigned_item_status`)
  and five new tables (`attendees`, `attendee_custom_field_values`,
  `attendee_notes`, `related_attendees`, `assigned_items`) under
  `packages/database/src/{enums,schema}/`, with repository factories carrying batch
  lookups + the server-side `display_number` allocator.
- New Zod input schemas + **new attendee-value validators** and the 14 new
  event-scoped permission keys in `@runsheet/validation`.
- New API module `apps/api/src/modules/attendees/` (one resolver per file) with
  SDL, DataLoaders, the `Event.attendees` connection, lookups, and the
  attendee/value/note/related/assigned-item mutations.
- 14 new activity types and event-scoped permission keys (13 `attendee.*` under
  `attendees` + the new `item.assign` under `items`), seeded to roles and exposed
  in the dashboard role editor with copy/category support.
- The attendees dashboard surface under the `0024` event shell (list + detail
  drawer), replacing the current `EventSectionPlaceholder`. The list is **virtualized
  and status-grouped** (collapsible Pending/Approved/Declined sections with
  server-provided counts) via **generic, reusable DataTable virtualization + grouping**
  in `packages/ui` (`@tanstack/react-virtual`) plus `AttendeeConnection.groupCounts`.

## Task Order

| # | Task file | Purpose | Dependencies |
|---|-----------|---------|--------------|
| 01 | [01-implementation-readiness-and-scope-decisions.md](01-implementation-readiness-and-scope-decisions.md) | Record assumptions + recommended defaults (open questions, tab set, activity API, guestlist-move rule, status mapping, design gaps); no code/spec/doc edits | — |
| 02 | [02-validation-and-enums.md](02-validation-and-enums.md) | 3 enums + Zod input schemas + new attendee-value validators + 14 permission key constants (incl. `item.assign`) | 01 |
| 03 | [03-schema-and-repositories.md](03-schema-and-repositories.md) | 5 Drizzle tables + generated migration + 5 repo factories + `nextDisplayNumberForEvent` allocator (sub-sectioned 03a/03b) | 02 |
| 04 | [04-permissions-and-activity.md](04-permissions-and-activity.md) | Permission catalog categories + seeded roles + dashboard role-editor allowlist/copy/categories + 14 activity types + domain activity wrappers | 02 |
| 05 | [05-graphql-sdl-and-codegen.md](05-graphql-sdl-and-codegen.md) | Attendee SDL + required `attendeeActivity` query + codegen; inputs reject `source`/order/portal fields | 02, 03 |
| 06 | [06-dataloaders-field-resolvers-and-queries.md](06-dataloaders-field-resolvers-and-queries.md) | `Event.attendees` repo connection + DataLoaders + validation-owned `displayId` helpers + target activity feed + lookups + per-field read permissions | 03, 05 |
| 06a | [06a-attendee-status-group-counts.md](06a-attendee-status-group-counts.md) | `AttendeeConnection.groupCounts` (server-side facet counts, excludes `status`) + `countByStatus` repo + grouped ordering/deterministic cursor | 03, 05 |
| 07 | [07-attendee-crud-status-and-soft-delete-mutations.md](07-attendee-crud-status-and-soft-delete-mutations.md) | create/update/approve/decline/change-guestlist/delete(soft)/restore | 03, 04, 05 |
| 08 | [08-value-note-related-and-assigned-item-mutations.md](08-value-note-related-and-assigned-item-mutations.md) | set-values + notes + related + assign/remove items (eligibility + boundary) | 03, 04, 05 |
| 09 | [09-dashboard-gql-and-hooks.md](09-dashboard-gql-and-hooks.md) | gql.tada documents (incl. `groupCounts`) + module api/ hooks (incl. paginated load-more); consume task-04 permission constants | 04, 05 (+06/06a/07/08) |
| 09a | [09a-datatable-generic-virtualization.md](09a-datatable-generic-virtualization.md) | **packages/ui** — generic DataTable virtualization (`@tanstack/react-virtual`, flattened render model, data-source agnostic) | DataTable |
| 09b | [09b-datatable-generic-grouping.md](09b-datatable-generic-grouping.md) | **packages/ui** — generic DataTable grouping (collapsible group headers, counts, domain-agnostic config) | 09a |
| 10 | [10-attendee-surface-shell-list-and-states.md](10-attendee-surface-shell-list-and-states.md) | Replace current route stub; `WorkspaceDetailLayout` **virtualized + status-grouped** list + drawer route + search/filters/states | 09, 09a, 09b, 06a |
| 11 | [11-attendee-create-and-edit-forms.md](11-attendee-create-and-edit-forms.md) | Create/edit drawer forms + shared custom-field value editor | 09, 10 |
| 12 | [12-detail-drawer-routing-details-and-fields-tabs.md](12-detail-drawer-routing-details-and-fields-tabs.md) | Drawer tab routing + Overview/Details + custom-field values + related-section placement | 09, 10, 11 |
| 13 | [13-items-notes-related-and-activity-tabs.md](13-items-notes-related-and-activity-tabs.md) | Items (assign/remove only) + Notes + Overview related section + Activity tab formatting | 09, 12 |
| 14 | [14-permission-archived-mobile-and-accessibility.md](14-permission-archived-mobile-and-accessibility.md) | Permission-aware/read-only/archived states + mobile + a11y | 10, 11, 12, 13 |
| 15 | [15-tests-and-manual-qa.md](15-tests-and-manual-qa.md) | Backend unit + integration, dashboard logic, DataTable grouping/virtualization, manual/design QA | 06, 06a, 07, 08, 09a, 09b, 10–14 |
| 16 | [16-verification-and-cleanup.md](16-verification-and-cleanup.md) | Final gate sweep | 01–15 |

## Dependency Graph

```
01 readiness + scope decisions
   └── 02 validation + enums
         ├── 03 schema + repositories
         │     ├── 05 SDL + codegen
         │     │     ├── 06 dataloaders + field resolvers + queries
         │     │     ├── 06a attendee status group counts (groupCounts)
         │     │     ├── 07 attendee CRUD/status/soft-delete mutations
         │     │     ├── 08 value/note/related/assigned-item mutations
         │     │     └── 09 dashboard gql + hooks
         │     │           ├── 10 surface shell + virtualized, grouped list + states  (← 09,09a,09b,06a)
         │     │           │     └── 11 create/edit forms (+ shared field editor)
         │     │           │           └── 12 detail drawer + Overview tab           (← 09,10,11)
         │     │           │                 └── 13 Items/Notes/Related section/Activity (← 09,12)
         │     │           └── 14 permission/archived/mobile/a11y                    (← 10,11,12,13)
         │     └── (06/06a/07/08 also depend on 03)
         └── 04 permissions + activity   (→ 07, 08, 09)
   packages/ui (parallel): 09a DataTable virtualization → 09b DataTable grouping   (→ 10)
   15 tests + manual QA   (← 06,07,08,10–14)
   16 verification + cleanup   (← 01–15)
```

## Suggested Implementation Sequence

1. **01** first (decisions only; no code). It resolves the tab-set, activity-API,
   and guestlist-move decisions the later tasks depend on.
2. **02 + 03 + 04** as the backend foundation. Land **03 as two PRs** — `03a`
   (tables + migration + re-exports), then `03b` (repos + allocator) — because it
   is the densest task.
3. **05** (SDL + codegen), then **06/07/08** (read API, then the two mutation
   tasks) once `04` permission keys and activity types exist.
4. **06a** (group counts) alongside the read API, and **09a → 09b** (generic DataTable
   virtualization → grouping in `packages/ui`, landable in parallel). Then **09** (gql
   documents + hooks), then **10 → 11 → 12 → 13** for the surface (10 consumes
   09a/09b/06a), with **14** (permission/archived/mobile/a11y) landing across them.
5. **15** (tests + manual/design QA), then **16** (final verification).

Total: 19 tasks (incl. 06a / 09a / 09b). PR cadence: ~7–9 PRs.

## Cross-Spec Dependencies

- **0024 (Event dashboard shell):** provides the event route context, the canonical
  event UUID via `EventProvider`, and the current attendees route stub this spec
  replaces.
- **0026 (Guestlists & custom fields):** provides guestlist `code_prefix` (display
  IDs), the custom-field definitions that attendee values reference, and the
  per-field-type validation rules reused by the new attendee-value validators.
- **0027 (Items):** provides the `items` records that `assigned_items` link to and
  the item assignability scope/guestlist-targeting/date scoping checked on assign.
- **0032 (Partner orders):** later adds `attendees.order_id` / `assigned_items.order_id`
  columns + FKs and widens `assigned_item` status usage. **Not** added here.
- **0033 (External order portal):** later adds `source = order_portal` submission +
  `attendee.submitted`. **Not** added here.
- **Future Briefing spec:** later adds the briefing columns + token lifecycle.
  **Not** added here.

## Out of Scope

- Briefing codes / rendering / `briefing_token_hash`, `briefing_last_opened_at`,
  `briefing_open_count` (future Briefing spec).
- Check-in records, undo, attendee-present state (future Check-in spec).
- Item issuing + downloadable files (`issued_at`, `issued_by_*`, `issue_source`,
  `download_file_id`) (future Check-in / Briefing specs).
- Order portal submission, `source = order_portal`, `attendee.submitted` (`0033`).
- Item request/approve/decline/revoke lifecycle, allocation, order review (`0032`).
- Reports / exports.
- `attendees.order_id` / `assigned_items.order_id` (`0032`).
- Hard delete as a product action; email-uniqueness enforcement.
- **`IssuedItemRow` and any issue / check-in / allocation / batch / export UI** in
  the attendee surface. The Items tab is assign/remove only.

## Open Questions

Carried from the spec; all **non-blocking** (spec defaults apply). Recorded in
Task 01 as assumptions to confirm.

- **Briefing columns deferred** — future Briefing spec owns them; none added now.
- **Custom-field value actor columns** — use `*_by_user_id`; `0033` may rename.
- **Assigned-item minimal subset** — internal assign → `approved`, remove →
  soft-delete; full enum stored.
- **Per-guestlist required email** — email optional; per-guestlist flag deferred.
- **Attendee plan limit (soft)** — not enforced; `getAttendeeSoftLimitStatus` stub
  stays a no-op.

Planning decisions surfaced during design/repo validation (also in Task 01):

- **Tab set** — design shows 4 tabs (Overview/Items/Notes/Activity); spec lists 6
  (adds Fields, Related). Locked default: follow the 4-tab design; custom-field
  values and related attendees live in Overview, with no standalone Fields/Related
  tabs unless design sign-off amends Task 01.
- **Activity-tab API** — add a target-filtered `attendeeActivity(attendeeId, …)`
  query (today's `workspaceActivity` has no target filter). The Activity tab must
  render this query in `0029`; no stub.
- **Guestlist move + unsatisfied required fields** — recommended: reject the move
  (spec §Validation Rules), preserving/hiding non-required values.
- **Status surface** — render only `pending`/`approved`/`declined`; never the
  `issued`/`checked-in` variants that exist on `StatusCircle`.

## Final validation commands

Run the relevant focused commands during implementation:

```bash
pnpm db:generate
pnpm db:check
pnpm codegen
pnpm codegen:check
pnpm typecheck
pnpm test
pnpm test:integration
pnpm lint
pnpm ai:check
pnpm verify
```

## Completion Checklist

- [ ] Task 01 assumptions + recommended defaults recorded and confirmed with a
      human; tab-set, activity-API, and guestlist-move decisions locked.
- [ ] Three enums + the five tables exist via a generated migration; re-exported
      from `packages/database/src/{enums,schema}/index.ts`.
- [ ] Repository factories with `listByEventIds`/`listByAttendeeIds` batch helpers
      and the `nextDisplayNumberForEvent` advisory-lock allocator (not row count).
- [ ] New attendee-value validators (reusing 0026 per-type rules) with unit tests;
      Zod input schemas implemented.
- [ ] 14 permission keys (13 `attendee.*` under `attendees` + `item.assign` under
      `items`) in the catalog + `OPERATIONAL_EVENT_PERMISSION_KEYS`, assigned to
      seeded roles, and added to the dashboard `EVENT_ROLE_PERMISSION_KEYS`
      allowlist plus role-editor copy/category labels.
- [ ] 14 activity types in `core/activity/types.ts`; domain wrappers record only
      safe metadata (no free-text name/email/note body/value contents).
- [ ] Attendee SDL + required `attendeeActivity` implemented; inputs reject
      `source`/order/portal fields; `pnpm codegen` / `codegen:check` clean.
- [ ] `Event.attendees` connection via a repository helper (not a DataLoader);
      DataLoaders for batch-by-id + child collections; derived `displayId` +
      `@runsheet/validation` parse/format helpers; activity target-feed helper;
      per-field read permissions (`notes.view`/`related.view`/`event.activity.view`
      + `attendee.activity.view`).
- [ ] `AttendeeConnection.groupCounts` + `countByStatus` (server-side facet counts,
      `GROUP BY status`, excludes `status`) and deterministic grouped ordering
      (`status → display_number → id`) with stable cursors (06a).
- [ ] Generic DataTable virtualization (`@tanstack/react-virtual`) + grouping in
      `packages/ui` (flattened render model, collapsible domain-agnostic group headers,
      real-id keys), reusable by future high-volume screens (09a/09b).
- [ ] Attendee CRUD/status/guestlist/soft-delete + value/note/related/assigned-item
      mutations, with assign eligibility and the assigned-items status boundary.
- [ ] Dashboard gql documents (incl. `groupCounts`) + hooks (incl. paginated
      load-more); list + detail surface replaces the current route stub — **virtualized
      + status-grouped** (default pending → approved → declined, collapsible, server
      counts); create/edit forms + shared field editor; detail tabs per the Task 01 tab
      decision, with related attendees in Overview.
- [ ] Permission-aware / archived-read-only / access-limited / mobile / a11y
      behavior implemented; status surface limited to the three MVP statuses.
- [ ] Backend unit + integration tests, dashboard logic tests, and the manual /
      Storybook/design-QA checklist cover every behavior in the spec Test Plan.
- [ ] Generated artifacts and migrations are produced by repo commands, not
      hand-edited.
- [ ] `pnpm codegen` / `codegen:check`, `pnpm db:check`, `pnpm typecheck`,
      `pnpm test`, `pnpm test:integration`, `pnpm lint`, `pnpm ai:check`, and
      `pnpm verify` pass (or environment blockers are documented with exact output).
