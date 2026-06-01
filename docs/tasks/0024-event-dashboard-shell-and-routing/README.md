# 0024 Event Dashboard Shell and Routing Tasks

## Spec

[docs/specs/0024-event-dashboard-shell-and-routing.md](../../specs/0024-event-dashboard-shell-and-routing.md)
— Status: **ready-for-review** (implementation-deviation notes applied; promote
to `approved` only after explicit review).

## Implementation Deviations

These task files were written before the final implementation pass. The current
repo follows the spec's active implementation notes:

- **No backfill script.** Task 05 was dropped because the repo is greenfield and
  there are no production event rows to preserve; new events and seed data write
  slugs directly.
- **Generated migration pair, no runbook backfill.** The committed migrations add
  nullable `events.slug` + the unique index, then set the column `NOT NULL` in a
  follow-up generated migration. There is no reviewed backfill run command.
- **No UUID→slug redirect.** UUID-shaped event segments render the same
  not-found-safe state as missing/forbidden/soft-deleted slugs. Internal links
  use event slugs.
- **Event sidebar shell.** The workspace sidebar is replaced by the event
  sidebar inside event routes. The old horizontal shell/header language in the
  task bodies is historical.
- **Members moved under Settings.** 0025 folded the standalone Members route into
  `Settings → Memberships`; `$eventSlug/members` now redirects there.

Task files assume the spec's Decisions Applied plus the readiness
clarifications locked in Task 01:

- **Event slug mirrors the workspace-slug pattern**
  (`apps/api/src/modules/workspaces/workspace/slug.ts`,
  `apps/api/src/modules/workspaces/mutations/create-workspace.ts`); the
  **UUID stays canonical** for foreign keys, loaders, and mutations.
- **`eventBySlug` is not-found-safe** — returns `null` for
  missing / forbidden / soft-deleted via a **non-throwing** `event.view`
  check (mirrors `workspace-by-slug.ts`), never the throwing
  `requireEventPermission`.
- **Plain unique `(workspace_id, slug)`** (not partial); soft-deleted rows
  keep reserving their slug; `eventBySlug` excludes soft-deleted; hard delete
  frees the slug.
- **Generated migrations:** the committed pair adds the **nullable** column
  **and** the plain unique index, then flips it to `NOT NULL`; no backfill script
  is present in the implementation.
- **`events/new` create entry point is preserved** as a static placeholder
  route; the real create UI remains 0028.
- **Reused typed errors** `SLUG_RESERVED`, `SLUG_TAKEN`, `CONFLICT`
  (`MAX_SLUG_ATTEMPTS = 5`). No new error codes.

## Overview

Spec 0024 introduces:

- One new column (`events.slug`) + a plain unique index
  `(workspace_id, slug)`, delivered in generated migrations without a backfill
  script.
- A new event slug helper (`apps/api/src/modules/events/event/slug.ts`) plus
  `RESERVED_EVENT_SLUGS` / `isReservedEventSlug` / `eventSlugSchema` in
  `@runsheet/validation`.
- Two new repository methods (`findNonDeletedByWorkspaceAndSlug`,
  `createIfSlugAvailable`) + a workspace-scoped slug-existence check.
- Server-owned slug generation/validation inside the existing
  `createEvent` / `updateEvent` resolvers (optional `slug` input).
- One new GraphQL query (`eventBySlug`) + a new non-null `Event.slug`
  output field.
- Dashboard: a new gql.tada document + hook, a slugged event route tree
  (`events/$eventSlug/*`), not-found-safe UUID-shaped segments, an event
  sidebar shell + `EventProvider` context, permission-aware nav with placeholder
  child routes, and a preserved `events/new` placeholder.
- **No new permission keys, no new activity types, no new tables.**

## Task Order

| # | Task file | Purpose | Dependencies |
|---|-----------|---------|--------------|
| 01 | [01-spec-and-docs-finalization.md](01-spec-and-docs-finalization.md) | Apply minor spec clarifications; amend `events.md` + `CONVENTIONS.md`; resolve open questions | — |
| 02 | [02-event-slug-helper-and-reserved-set.md](02-event-slug-helper-and-reserved-set.md) | `RESERVED_EVENT_SLUGS` / `isReservedEventSlug` / `eventSlugSchema` + `event/slug.ts` + unit tests | 01 |
| 03 | [03-migration-a-slug-column-and-repo-methods.md](03-migration-a-slug-column-and-repo-methods.md) | Migration A (nullable `slug` + plain unique index) + repo slug methods | 01 |
| 04 | [04-create-update-slug-write-path.md](04-create-update-slug-write-path.md) | Optional `slug` input SDL + server-owned slug gen/validation in `createEvent`/`updateEvent` + integration tests | 02, 03 |
| 05 | [05-backfill-event-slugs.md](05-backfill-event-slugs.md) | **Dropped** — no backfill script in current greenfield implementation | 02, 03 |
| 06 | [06-migration-b-slug-not-null.md](06-migration-b-slug-not-null.md) | Generated follow-up migration (`events.slug` → `NOT NULL`) | 04 |
| 07 | [07-event-by-slug-query-and-output-field.md](07-event-by-slug-query-and-output-field.md) | `eventBySlug` query + `Event.slug` output + mapper + integration tests | 03, 06 |
| 08 | [08-dashboard-event-by-slug-document-and-hook.md](08-dashboard-event-by-slug-document-and-hook.md) | gql.tada `EventBySlugQuery` + `useEventBySlugQuery` hook | 07 |
| 09 | [09-route-migration-and-uuid-redirect.md](09-route-migration-and-uuid-redirect.md) | `$eventId` → `$eventSlug` route tree, not-found-safe UUID-shaped segments, preserved `events/new` placeholder | 08 |
| 10 | [10-event-shell-layout-and-context.md](10-event-shell-layout-and-context.md) | Event shell layout, states, archived banner, `EventProvider` + `useActiveEvent()` context | 08, 09 |
| 11 | [11-event-nav-and-placeholder-standard.md](11-event-nav-and-placeholder-standard.md) | Permission-aware event nav + placeholder child routes + shared placeholder standard + mobile | 10 |
| 12 | [12-dashboard-logic-tests-and-qa.md](12-dashboard-logic-tests-and-qa.md) | `*.test.ts` for pure helpers (transport error classification / nav gating) + manual QA checklist | 09, 10, 11 |
| 13 | [13-verification-and-cleanup.md](13-verification-and-cleanup.md) | Codegen/typecheck/test/verify sweep; confirm no `$eventId` drift; docs cross-checks | 01–12 |

## Dependency Graph

```
01 docs/spec finalization
   ├── 02 slug helper + validation
   └── 03 Migration A (nullable slug + unique index) + repo methods
         └── 04 create/update slug write path
               └── 06 generated NOT NULL migration
                     └── 07 eventBySlug + Event.slug output
                           └── 08 dashboard gql doc + hook
                                 └── 09 route migration + not-found-safe UUID-shaped segments
                                       └── 10 event shell + EventProvider
                                             └── 11 nav + placeholders
                                                   └── 12 dashboard logic tests + QA
                                                         └── 13 verification + cleanup
```

## Suggested Implementation Sequence

1. Land **01** standalone (docs only).
2. Land **02** (validation package + slug helper, pure).
3. Land **03 + 04** as one backend PR: generated nullable `slug` + unique
   index, repository methods, and the create/update slug write path.
4. Land **06** as the generated `NOT NULL` follow-up. This implementation has
   no backfill script because there are no legacy production event rows.
5. Land **07** (eventBySlug + `Event.slug` output field) once every row is
   guaranteed to have a slug.
6. Land **08–12** as the dashboard PR(s): gql document + hook, slugged route
   tree, event sidebar shell + context, nav + placeholders, logic tests + QA.
   Split into 2–3 reviewable PRs if large (08+09 routing; 10+11 shell/nav;
   12 tests/QA).
7. Land **13** (verification + cleanup) before merge to `main`.

Total: 13 tasks. PR cadence: ~7 PRs.

> **Deployment note:** this implementation assumes greenfield data for event
> slugs. The generated `NOT NULL` migration must not be applied to an
> environment containing legacy event rows without first assigning slugs there.

## Cross-Spec Dependencies

- **0025 (Event settings & memberships):** owns the Settings → General edit UI
  that surfaces an explicit slug change (using the `updateEvent` slug semantics
  shipped in Task 04 and the `SLUG_*` typed errors). The Settings nav entry and
  its `event.settings.manage` / `event.members.manage` gating are already wired
  in Task 11.
- **0026 (Guestlists & custom fields):** introduces `guestlist.view`; Task 11
  shows the Guestlists nav entry to any `event.view` holder as a placeholder
  and 0026 refines that gating when it ships. _(Renumbered from 0027 so the
  guestlists data model lands before the Create Event flow that depends on it.)_
- **0027 (Items):** new spec introducing the item data model + `item.*` keys;
  Task 11 shows the Items nav entry to any `event.view` holder as a placeholder
  and 0027 replaces that placeholder when it ships.
- **0028 (Event create & lifecycle):** replaces the `events/new` static
  placeholder added here with the real create flow (v13 design); adds the
  `event.activated` activity type. The lifecycle UI mounts inside the shell
  built here. _(Renumbered from 0026 so the spec lands after its data-model
  dependencies 0026 (guestlists) and 0027 (items).)_

## Out of Scope

- Event create / lifecycle UI (0028); event settings / memberships UI (0025);
  guestlists / custom fields implementation (0026); items implementation (0027).
- Editing event details (name/slug/image/timezone/dates) from the dashboard —
  only backend slug generation in `createEvent`/`updateEvent` is touched here.
- Attendees, items, check-in, templates, partners, orders, approvals, external
  app, briefings, reports/exports.
- Real overview metrics/counts/charts; SSE/live updates; workspace user
  management.
- New permission keys, new activity types, new tables.

## Completion Checklist

- [ ] `docs/domains/events.md` documents the event `slug` (Event Record field +
  soft-delete reservation behavior); `docs/ai/CONVENTIONS.md` documents the
  event-slug convention; spec Open Questions resolved (Task 01).
- [ ] `events.slug` exists (nullable + plain unique `(workspace_id, slug)` after
  Migration A; `NOT NULL` after Migration B), via generated migrations only.
- [ ] `RESERVED_EVENT_SLUGS` includes `new`; `isReservedEventSlug` +
  `eventSlugSchema` + `event/slug.ts` helper shipped with unit tests
  (incl. empty-normalized cases).
- [ ] Repo methods `findNonDeletedByWorkspaceAndSlug`, `createIfSlugAvailable`,
  and a slug-existence check exist; data-access only.
- [ ] `createEvent` generates a unique slug when omitted, honors an explicit
  slug, and rejects collisions/reserved/exhaustion with `SLUG_TAKEN` /
  `SLUG_RESERVED` / `CONFLICT`; `updateEvent` keeps slug on name-only change,
  updates on explicit slug, treats same-slug as a no-op, and excludes self from
  the collision check.
- [ ] No backfill script is present; all event creation and seed paths provide
  slugs before `events.slug` becomes `NOT NULL`.
- [ ] `eventBySlug` enforces workspace scope + `event.view` and returns `null`
  indistinguishably for missing / forbidden / soft-deleted; never leaks
  cross-workspace existence.
- [ ] Dashboard event routes use `$eventSlug`; UUID-shaped segments and
  missing/forbidden/soft-deleted slugs render the single not-found-safe state.
- [ ] Event shell renders header/breadcrumb/title, an archived read-only
  banner, and exposes the canonical event UUID via `EventProvider` /
  `useActiveEvent()`.
- [ ] Permission-aware nav present in the documented order; Settings gated by
  `event.settings.manage` / `event.members.manage`, Activity by
  `event.activity.view`; other sections shown to any `event.view` holder; no
  invented keys. Mobile nav works.
- [ ] Shared placeholder standard documented; child placeholder routes render.
- [ ] `events/new` create entry point still works (static placeholder).
- [ ] Dashboard `*.test.ts` cover pure routing/nav/settings helpers; no
  JSX/render tests.
- [ ] `pnpm codegen` / `codegen:check` clean (no drift); `pnpm typecheck`,
  unit + integration, and `pnpm verify` pass; `routeTree.gen.ts` regenerated,
  not hand-edited.
