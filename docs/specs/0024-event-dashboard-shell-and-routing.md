# 0024 — Event Dashboard Shell and Routing

## Status

shipped

The event dashboard shell + slug routing, permission-gated navigation, and the
not-found-safe missing/forbidden/soft-deleted handling are live; the surfaces that build
on this shell (0025–0028, 0035) shipped on top of it.

## Implementation Deviations (active development)

Decided during implementation — greenfield, no production data or legacy URLs to preserve:

- **No backfill.** The one-time slug backfill script (Task 05) was dropped; this repo is still greenfield with no production event rows to preserve, and every event row gets its slug from `createEvent` and the seeders.
- **Generated migration pair, no runbook backfill.** The committed migrations add `events.slug` as nullable with the unique `(workspace_id, slug)` index, then set it `NOT NULL` in the next generated migration. There is no intermediate backfill script because there are no legacy event rows in deployed data.
- **No UUID→slug redirect.** `/:workspaceSlug/events/:uuid` renders the not-found-safe state rather than redirecting; internal links (e.g. the activity-feed event badge) navigate by slug. The slug lookup itself stays not-found-safe for missing / forbidden / soft-deleted.
- **Event-scoped sidebar shell (replaces the horizontal section nav).** Event routes no longer render a top event header + horizontal section strip layered on top of the workspace sidebar. Instead, inside an event route the workspace `DashboardSidebar` is **replaced** by a dedicated `EventSidebar` (event switcher header, a Back to Events link, grouped event nav, and the shared account footer), rendered in the single shell-level `SidebarProvider`. The swap is driven by `staticData.routeShell.sidebar: "event"`, resolved by `@/components/shell/route-shell/resolver` (`resolveSidebar`) into a three-state result: **pending → `EventSidebarSkeleton`** (full-shape sidebar skeleton during event loading, no layout shift), **ready → `EventSidebar`** (reading the event from the shell route loader data), and **absent → workspace sidebar fallback** (the not-found-safe / archived / error content renders beside it, exactly as before). The main content area is route-driven and does not duplicate the nav as tabs. `route.tsx` keeps the `EventProvider` + archived banner + `<Outlet/>`; `EventShellLayout` / `EventShellHeader` / `EventShellNav` are removed. Current nav groups: Overview; Attendees; **Resources** (Briefings, Templates); **Operations** (Check-in, Activity); **Manage** (Reports, Settings). Settings expands to General, Guestlists, Items, and Members when the viewer holds the relevant view/manage keys. The obsolete `$eventSlug/members`, `$eventSlug/guestlists`, and `$eventSlug/items` routes redirect to their Settings sub-pages; the `orders` placeholder route is retained but is no longer a sidebar entry.

Historical task docs may still mention the abandoned backfill script/runbook,
UUID redirect, or horizontal event nav. Treat the decisions above and the updated
sections below as authoritative for the implemented 0024 shape.

## Context

Event backend CRUD (create/update/activate/archive/restore/delete event, event dates, event memberships), the `event` and `events` queries, the event-permission union, and schedule-state derivation are already shipped in `apps/api/src/modules/events` and `@runsheet/database`. The dashboard event **list** is shipped (`apps/dashboard/src/modules/events/components/events-index-page.tsx`). The event **detail** route is still a placeholder: `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventId.tsx` renders `UnfinishedRouteState`, with no nav shell and no sub-routes.

This spec builds the real event dashboard shell — the layout, navigation, and routing foundation every later event-domain spec mounts inside — and introduces **event slugs in URLs**: detail routes move from `events/$eventId` (UUID) to `events/$eventSlug`, while the UUID stays the canonical internal identifier for foreign keys, loaders, and mutations.

This is primarily a dashboard spec plus the minimal API/schema needed to add and resolve event slugs. It does **not** include any UI for editing event details (that is `0025`) or creating/lifecycle (that is `0028`); the only backend write touched here is server-side slug generation inside the existing `createEvent`/`updateEvent` resolvers so the new column is never inconsistent.

## Goals

- Replace the event-detail placeholder with a real, permission-gated event dashboard shell.
- Establish the event route tree and a documented child-route convention that all later event specs reuse.
- Introduce event slugs: human-readable, workspace-unique URLs (`/:workspaceSlug/events/:eventSlug`) backed by a stable UUID.
- Resolve a slug to its canonical event and pass the canonical UUID to child routes via route context.
- Provide a single not-found-safe state for missing / forbidden / soft-deleted slugs (no existence leak), plus loading/error states and an archived read-only banner.
- Provide a standard placeholder component future specs replace.
- Use slug URLs for event routes; old UUID-shaped URLs render the same not-found-safe state as any missing slug.

## Non-Goals / Out of Scope

- **Editing existing event details** (name/slug/image/timezone/dates) — owned by `0025` Settings → General. `0024` adds only backend slug generation inside `createEvent`/`updateEvent`; it ships no event-detail edit UI.
- Event create/lifecycle UI (owned by `0028`).
- Event settings page and memberships UI (owned by `0025`).
- Any event-domain business data (guestlists, custom fields, attendees, items, orders, templates, briefings, check-in, reports).
- Real overview metrics/counts and charts. SSE/live updates. Any workspace user management.

## Product Docs Consulted

- `docs/product/mvp.md`
- `docs/product/core-flows.md`

## Domain Docs Consulted

- `docs/domains/events.md` (event lifecycle, status, permissions, access rules, security rules)
- `docs/domains/users-roles-and-permissions.md` (event-scoped permission union)
- `docs/domains/guestlists.md` (existing per-event guestlist-slug pattern as precedent)

## Decisions Applied

- **Event slug is new.** `docs/domains/events.md` does not currently model an event slug. This spec adds it and **amends `docs/domains/events.md`** (Event Record fields, Important Behaviors) and the slug section of `docs/ai/CONVENTIONS.md`. It mirrors the shipped workspace-slug pattern (`apps/api/src/modules/workspaces/workspace/slug.ts`; `apps/api/src/modules/workspaces/mutations/create-workspace.ts`) and the per-event guestlist-slug rules in `docs/domains/guestlists.md`.
- **UUID stays canonical** (`docs/domains/events.md` §"Data Model Notes"). The slug is for routing/readability only and is **never** an authorization input.
- **Not-found-safe for missing / forbidden / soft-deleted.** `eventBySlug` returns `null` for all three (mirrors `apps/api/src/modules/workspaces/queries/workspace-by-slug.ts`), and the UI renders a single not-found-safe state for all three. There is no distinct "forbidden" page for slug lookup — distinguishing forbidden from missing would leak that the event exists.
- **Plain unique `(workspace_id, slug)`** (not partial). Soft-deleted events keep reserving their slug; `eventBySlug` excludes soft-deleted rows; hard delete frees the slug.
- **Reuse existing typed slug errors** (`SLUG_RESERVED`, `SLUG_TAKEN`, `CONFLICT`) from the workspace create pattern, not new error codes.
- **No slug backfill/runbook.** The generated migrations are safe for this
  greenfield repo because there are no legacy event rows; any future environment
  with pre-slug event rows must assign slugs before applying the `NOT NULL`
  migration.
- **Mobile event nav reuses the existing shadcn `SidebarTrigger` / sidebar pattern** from `@runsheet/ui`. No new design-system control is introduced for mobile event navigation.
- **`activateEvent` activity coverage is deferred to `0028`.** Whether activate (draft→active) is captured via `event.updated` or a new `event.activated` type is decided by `0028`, not `0024`. `0024` introduces no activity types.

## Data Model Changes

`packages/database/src/schema/events.ts`:

- Add `slug text` to `events`, ultimately `NOT NULL` with a **plain unique index** on `(workspace_id, slug)` (unique per workspace; events are not globally unique, unlike workspaces). **Not** a partial index.

Soft-delete policy (consistent with the plain unique index):

- Soft-deleted events (`deleted_at IS NOT NULL`) keep reserving their slug; the row remains, so `(workspace_id, slug)` stays occupied.
- `eventBySlug` does **not** load soft-deleted events into the shell — a soft-deleted slug returns the same not-found-safe result as a missing slug.
- A slug is freed only by hard delete (row removed; administrative cleanup only per `docs/domains/events.md` §"Deletion").

Generated migration plan (current implementation, compliant with "migrations are
generated, never hand-edited", per `docs/dev/operating-manual.md`):

1. **Migration A (generated):** add `events.slug` as nullable and add the plain
   unique index on `(workspace_id, slug)`. The nullable column plus plain unique
   index is multi-NULL-safe because Postgres treats NULLs as distinct.
2. **No one-time backfill script.** This repo is still greenfield with no
   production event rows to preserve. `createEvent` and the seed/test paths
   provide slugs for new rows.
3. **Migration B (generated):** flip `events.slug` to `NOT NULL`. The unique
   index on `(workspace_id, slug)` already exists from Migration A and is not
   added here.

Run order: Migration A -> Migration B. Do not apply Migration B to an
environment that already contains legacy event rows without first assigning
slugs to those rows.

Repository (`packages/database/src/repositories/events/`): add a lookup by `(workspace_id, slug)` excluding soft-deleted rows (e.g. `findNonDeletedByWorkspaceAndSlug` — named for the soft-delete filter, not event status `ACTIVE`; the method excludes `deleted_at IS NOT NULL` rows but does **not** filter `status`) and a workspace-scoped slug-existence check for uniqueness retries. Data-access only; no slug generation in the repository.

## API or Handler Changes

Slug helper — `apps/api/src/modules/events/event/slug.ts` (mirrors `apps/api/src/modules/workspaces/workspace/slug.ts`): `toSlugBase` (reuse `toWorkspaceSlugBase`: lowercase; letters/digits/hyphens; collapse/trim; cap 60), `eventSlugForAttempt(base, attempt)` (`-2`, `-3`, … ≤ 60), `eventSlugCandidates(value, maxAttempts)` (skips reserved). Minimal event reserved set including `new` (keeps the create route unambiguous); reuse the reserved-slug approach from `apps/api/src/modules/workspaces/workspace/helpers/reserved-slugs`.

SDL (`apps/api/schema/event.schema.graphql`): add `slug: String!` to `type Event`; add optional `slug: String` to `CreateEventInput` and `UpdateEventInput`; add the query

```graphql
eventBySlug(workspaceSlug: String!, eventSlug: String!): Event
```

`eventBySlug` resolver — `apps/api/src/modules/events/queries/event-by-slug.ts` (one resolver per file), mirroring `workspace-by-slug.ts`:

1. `requireAuth(ctx)`.
2. Resolve the workspace by `workspaceSlug` (`ctx.repos.workspaces.findBySlug`); return `null` if missing or deactivated.
3. Find the event by `(workspace_id, slug)` **excluding soft-deleted**; return `null` if missing or `deletedAt !== null`.
4. Resolve the event-permission union **non-throwingly** and return `null` when `event.view` is absent — mirror `workspace-by-slug.ts`'s `permissions.has("workspace.view")` check. Do **not** call the throwing `requireEventPermission` (`apps/api/src/modules/events/helpers/permissions.ts`, which throws `FORBIDDEN`); a thrown error would distinguish forbidden from missing.
5. Map via `toEventParent` + `deriveScheduleState`. Missing, forbidden, and soft-deleted are indistinguishable to the caller (all `null`). Mutations continue to take the event **UUID**.

Create/update slug semantics (server-owned; keeps the `NOT NULL` column consistent; reuses the workspace error pattern with `MAX_SLUG_ATTEMPTS = 5`):

- `createEvent` (`apps/api/src/modules/events/mutations/create-event.ts`):
  - If `input.slug` is **omitted** → generate from `input.name` by iterating `eventSlugCandidates` and selecting the first free per `(workspace_id, slug)` inside the transaction; if all attempts collide, `throw new ApiError("CONFLICT", "Could not allocate event slug")`.
  - If `input.slug` is **provided** → normalize; if reserved, `throwApiError("SLUG_RESERVED", …)`; if it collides per `(workspace_id, slug)`, `throwApiError("SLUG_TAKEN", …)` (no retry — the user picked it).
- `updateEvent` (`apps/api/src/modules/events/mutations/update-event.ts`):
  - A **name change does not change the slug.**
  - The slug changes **only** when `input.slug` is explicitly provided → normalize; reserved → `SLUG_RESERVED`; collision per `(workspace_id, slug)` → `SLUG_TAKEN`.

Run `pnpm codegen` after SDL changes.

## Permissions

Verified against the current catalog `apps/api/src/core/permissions/permissions.constants.ts` — `0024` references **only existing keys** and invents none:

- `event.view` (event-scoped) — enforced by `eventBySlug` and the shell route loader.
- `event.settings.manage`, `event.members.manage` (event-scoped) — gate the **Settings** nav entry (owned by `0025`).
- `event.activity.view` (activity category) — gates the **Activity** nav entry.

Nav-gating policy (no invented keys): the shell hides a nav entry only when a **known** permission key gates it. Current event-domain Settings children use their shipped keys (`guestlist.view` for Guestlists, `item.view` for Items, and the existing event settings/members keys for General/Members). Sections whose permission keys **do not exist yet** (Attendees, Orders, Templates, Briefings, Check-in, Reports) are shown to any viewer with `event.view` as placeholders; each owning spec refines the shell's gating when its permission key ships. Backend enforcement is always authoritative (`docs/domains/events.md` §"Security Rules"); nav visibility is convenience only.

## Activity Log

- No new activity types. Slug generation on create/update is covered by existing
  `event.created` / `event.updated`. An explicit slug change (via `0025`)
  records before/after slug in `event.updated` metadata — slugs are public, so
  old/new slug in metadata is acceptable; never include unrelated sensitive
  data.

## File Handling, If Relevant

- The shell reads `Event.image` (existing `event_image` kind) for the header where useful. No new file handling; image editing is `0025`.

## Token/Code Handling, If Relevant

- None. Slugs are public identifiers, never hashed, and never used for authorization.

## Validation Rules

- Slug normalization: lowercase; letters/digits/hyphens; collapse/trim hyphens; ≤ 60 chars.
- Uniqueness validated per `(workspace_id, slug)` at create and on explicit slug change; generated collisions resolved by `-N`; explicit collisions rejected (`SLUG_TAKEN`); reserved rejected (`SLUG_RESERVED`); allocation exhaustion → `CONFLICT`.
- Empty-normalized handling differs by path. On the **generated** path (no explicit `input.slug`), a `name` that normalizes to an empty string falls back to the shared slug-base fallback constant — `toWorkspaceSlugBase` already returns a fallback when normalization is empty — so generation always has a non-empty base. An **explicit** `input.slug` that normalizes to empty or is otherwise invalid is rejected as `INVALID_INPUT` at the schema boundary (the `workspaceSlugSchema`-style validator), never as `SLUG_TAKEN` or `SLUG_RESERVED`.
- `eventBySlug` returns `null` (never throws) for missing/forbidden/soft-deleted.

## State Transitions

- None introduced here. Status transitions are owned by `0028`. The shell renders all statuses; archived shows a read-only banner (see UI Notes).

## UI Notes

Route tree (TanStack Router file-based, `apps/dashboard/src/routes/_app/$workspaceSlug/events/`):

- **Replace** `events/$eventId.tsx` with: `events/$eventSlug/route.tsx` (layout), `events/$eventSlug/index.tsx` (Overview, default child), and stable placeholder child routes under `events/$eventSlug/<section>/...` for `guestlists`, `attendees`, `items`, `orders`, `templates`, `briefings`, `check-in`, `reports`, `activity`, `settings`.
- Do **not** keep both `$eventId` and `$eventSlug` sibling routes (they would
  conflict on the same path segment). The old `$eventId.tsx` is removed;
  UUID-shaped segments are handled by the normal slug lookup and render the
  not-found-safe state when no matching slug exists.
- Removing `events/$eventId.tsx` also removes today's `events/new` create entry point (the `eventId === "new"` branch). Removing it must **preserve `events/new`** via a **static `events/new.tsx` placeholder** that renders the existing `UnfinishedRouteState` create variant, and **repoint the two existing links** that currently target the `$eventId === "new"` route to the static `events/new` route. The static route also keeps `new` unambiguous against the `$eventSlug` segment (and matches the `new` entry in the reserved slug set). The real create UI remains `0028`.

Loader/query ownership & route context:

- The `route.tsx` layout owns the canonical event query resolved **by slug** (new hook `apps/dashboard/src/modules/events/api/use-event-by-slug-query.ts` + document under `src/graphql/queries/`). The resolved event is exposed through route context; child routes read it and never refetch the base event. Concrete contract:

  ```ts
  type EventRouteContext = {
    workspaceSlug: string;
    event: {
      id: string;            // canonical UUID — used by all child queries/mutations
      slug: string;          // current URL slug
      name: string;
      status: EventStatus;
      scheduleState: EventScheduleState | null;
      dates: EventDate[];
      permissions: string[]; // event permission keys for nav gating
    };
  };
  ```

  (Exact field set may extend, but `event.id` is the canonical UUID later specs use; `permissions` drives nav gating.)

States (single not-found-safe behavior):

- **loading** — full-shape event **sidebar skeleton** (`EventSidebarSkeleton`) in the sidebar slot plus the route's content pending state, sized to avoid layout shift when the event resolves.
- **error** — `RouteErrorState`.
- **missing / forbidden / soft-deleted** — one shared **not-found-safe** state (`RouteNotFoundState`-style). No distinct forbidden page for slug lookup. A generic access-denied state may still be used **inside an already-loaded shell** when a child route lacks a specific permission (existence is already known to the viewer at that point).
- **archived** (`status === ARCHIVED`) — shell renders with a read-only banner; mutating affordances hidden/disabled.

UUID-shaped URL behavior:

- The `$eventSlug` segment is always resolved through `eventBySlug`; the loader
  does not fall back to an event-id lookup.
- A UUID-shaped segment therefore behaves like any other missing slug and
  renders the not-found-safe state unless an event actually has that exact slug
  value (which normal slug validation prevents for generated/picked slugs).
- Internal links navigate by `event.slug`. There is no old-UUID bookmark support
  in the implemented greenfield route tree.

Other:

- **Breadcrumb + title**: workspace → Events → event name; page title reflects event + active sub-section.
- **Nav grouping/order** (event sidebar; superseding the original flat strip): Overview; Attendees; **Resources** group (Briefings, Templates); **Operations** group (Check-in, Activity); **Manage** group (Reports, Settings). Settings expands to General, Guestlists, Items, and Members, gated per the current permission policy (`guestlist.view`, `item.view`, and the existing event settings/members keys). The `orders` placeholder route is retained for later specs but is not a sidebar entry.
- **Mobile**: the event sidebar reuses the shell-level shadcn `SidebarProvider` / `SidebarTrigger`; on small screens it opens as the off-canvas sheet from the existing topbar trigger (no bespoke mobile nav).
- **Placeholder standard**: one shared `UnfinishedRouteState`-style component future specs replace; document its location/props.
- **Overview**: minimal placeholder only (no real counts/charts).
- Components under `apps/dashboard/src/modules/events/`; hooks under `…/events/api/`; documents under `apps/dashboard/src/graphql/`.

Security acceptance criteria:

- The slug is public and is never treated as authorization.
- Every slug lookup is scoped by workspace and enforces `event.view`.
- Missing, forbidden, and soft-deleted all produce the **same** not-found-safe result.
- UUID-shaped segments do not trigger an id lookup and never reveal whether a
  UUID exists in another workspace.
- No raw GraphQL variables, cookies, tokens, storage keys, or signed URLs are logged (per `docs/dev/operating-manual.md`).
- Slug-change activity metadata may include old/new slug (public); never unrelated sensitive data.

## Test Plan

- Backend unit (`*.test.ts`): event slug helper — normalization, `-N` collision suffixing, length cap, reserved-word skip.
- Backend integration (`*.integration.test.ts`):
  - `eventBySlug` returns the event for a permitted viewer; returns `null` (indistinguishably) for missing, forbidden, and soft-deleted; never resolves cross-workspace (same slug in two workspaces resolves to the correct one).
  - `createEvent` generates a unique slug when omitted; honors an explicit slug; `SLUG_TAKEN` on explicit collision; `SLUG_RESERVED` on reserved; `CONFLICT` on allocation exhaustion.
  - `updateEvent` keeps the slug when `input.slug` is absent (incl. name-only change); updates on explicit slug; typed errors on collision/reserved.
- Dashboard logic-only (`*.test.ts`): pure route/error helpers such as
  `isTransportAppError` and sidebar/nav active-state helpers. No JSX/render
  tests.
- Manual: open an existing event from the list -> lands on
  `/:workspaceSlug/events/:slug`; a UUID-shaped URL renders the same
  not-found-safe state as a missing slug; missing/forbidden/soft-deleted all
  render the same not-found-safe state; archived shows the read-only banner;
  child placeholders render.

## Open Questions

None blocking. The previously open items are now resolved decisions (see
§"Decisions Applied"): no backfill script/runbook is needed for the greenfield
implementation; mobile event nav reuses the existing shadcn `SidebarTrigger` /
sidebar pattern (no new control); and `activateEvent` activity coverage is
deferred to `0028`.

## Rollout/Migration Notes

- Sequence: generated Migration A (nullable `slug` + unique
  `(workspace_id, slug)`) -> generated Migration B (`NOT NULL`). No backfill
  script/runbook is committed for the current greenfield implementation.
- Ship backend slug generation in `createEvent`/`updateEvent` with the slug
  column so all new rows always have a slug.
- Route migration `$eventId` -> `$eventSlug` ships without an old-UUID redirect;
  UUID-shaped segments render the not-found-safe state.
- Amend `docs/domains/events.md` and `docs/ai/CONVENTIONS.md` to document event slugs as part of this spec's task set.
- Run `pnpm codegen`, `pnpm typecheck`, DB-backed integration tests, and `pnpm verify` before shipping.
