# 0028 Event Create and Lifecycle Tasks

## Spec

[docs/specs/0028-event-create-and-lifecycle.md](../../specs/0028-event-create-and-lifecycle.md)
- Status: **in progress**.

## Overview

Spec 0028 replaces the old minimal `createEvent` behavior with an atomic setup payload:

- `createEvent(workspaceId, input): Event!` creates the event, initial dates, initial guestlists, optional items, item-date links, and optional item-guestlist links in one transaction.
- The event is created internally, activated in the same transaction, returned as `ACTIVE`, and records `event.created` plus `event.activated`.
- The Create Event page lives at `/$workspaceSlug/events/new` and uses the existing app shell plus `SettingsPanel` composition.
- Sections are **Event basics**, **Dates**, **Guestlists**, **Items**.
- Lifecycle header actions are archive, restore, and delete. Restore uses `restoreEvent`.
- Copy from event is deferred and may only render as disabled/ghost UI.
- Create-time banner upload is deferred because live `event_image` upload requires an existing `eventId`.

No new permissions, tables, or migrations.

## Task Order

| # | Task file | Purpose | Dependencies |
|---|-----------|---------|--------------|
| 01 | [01-spec-finalization.md](01-spec-finalization.md) | Record the resolved API, index, activity, copy, image, and screenshot decisions | - |
| 02 | [02-validation-package.md](02-validation-package.md) | Replace `createEventInputSchema` with setup validation and tests | 01 |
| 03 | [03-backend-mutation.md](03-backend-mutation.md) | Replace `createEvent` SDL/resolver behavior and add integration coverage | 02 |
| 04 | [04-event-activated-activity.md](04-event-activated-activity.md) | Document and cover `event.activated` on create and existing activate path | 03 |
| 05 | [05-dashboard-gql-and-hook.md](05-dashboard-gql-and-hook.md) | Dashboard GraphQL documents and create/lifecycle hooks | 03 |
| 06 | [06-page-shell-and-layout.md](06-page-shell-and-layout.md) | Replace the new-event placeholder with the create page scaffold | 05 |
| 07 | [07-event-basics-section.md](07-event-basics-section.md) | Basics section: name, description, location, timezone | 06 |
| 08 | [08-dates-section.md](08-dates-section.md) | Dates section with quick-add, rows, validation, and overlap warnings | 06 |
| 09 | [09-guestlists-section.md](09-guestlists-section.md) | Guestlists section with quick-add and rows | 06 |
| 10 | [10-items-section.md](10-items-section.md) | Items section with applies-to dates and guestlist targeting | 06 |
| 11 | [11-bottom-action-and-readiness.md](11-bottom-action-and-readiness.md) | Readiness helper, payload builder, footer, submit flow | 07, 08, 09, 10 |
| 12 | [12-mobile-responsive.md](12-mobile-responsive.md) | Mobile layout, safe area, and touch targets | 11 |
| 13 | [13-lifecycle-actions-in-shell.md](13-lifecycle-actions-in-shell.md) | Header lifecycle actions and confirmations | 05 |
| 14 | [14-copy-from-existing-event.md](14-copy-from-existing-event.md) | Deferred copy-from-event follow-up | 11 |
| 15 | [15-tests-and-manual-qa.md](15-tests-and-manual-qa.md) | Test roll-up and manual QA | 11, 12, 13 |
| 16 | [16-verification-and-cleanup.md](16-verification-and-cleanup.md) | Final verification and stale-reference sweep | 01-13, 15 |

## Cross-Spec Dependencies

- **0024**: app shell, event slug routes, header slot, post-create navigation.
- **0025**: shared settings primitives and existing event settings patterns.
- **0026**: guestlist repository, validation, uniqueness, and activity helpers.
- **0027**: item repository, item-date, item-guestlist, enum, and validation helpers.
- **0022**: plan-limit helpers.

## Completion Checklist

- [ ] Task 01 decisions resolved in spec and task docs.
- [ ] `createEventInputSchema` accepts the full setup payload and has focused tests.
- [ ] `createEvent` resolver implements the full atomic transaction and returns `ACTIVE`.
- [ ] API integration tests cover rollback, permissions, workspace isolation, slug errors, missing show day, invalid timezone, index validation, item joins, and activity.
- [ ] Dashboard create document and `useCreateEvent` hook exist.
- [ ] New event route renders the full create page.
- [ ] Readiness states are exactly `empty`, `basics`, `validation`, `dates`, `ready`, `items`.
- [ ] Submit success replace-navigates to `/$workspaceSlug/events/$slug`.
- [ ] Lifecycle actions work for active and archived events.
- [ ] `pnpm codegen`, `pnpm typecheck`, `pnpm test:all`, and `pnpm verify` pass before completion is claimed.
