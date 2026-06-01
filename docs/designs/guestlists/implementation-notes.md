# Guestlists workspace consumer notes

Reference for what landed in the Settings → Guestlists migration to the
URL-driven `Workspace` layout. Reusable layout guidance lives in
[`../workspace.md`](../workspace.md); this document records the guestlist-specific
route, validation, and acceptance details. Items was the reference implementation
([`../items/implementation-notes.md`](../items/implementation-notes.md)).

---

## 1. Final path-route contract

A single TanStack file-based **optional path-param leaf** matches every URL
variation; the same `GuestlistsPage` instance stays mounted across all of them
(precondition for animated open/close of the detail pane).

| Route | `guestlistId` | `tab` | Resolved state |
|---|---|---|---|
| `…/settings/guestlists` | undefined | undefined | `{ kind: "list" }` |
| `…/settings/guestlists/new` | `"new"` | → `"details"` | `{ kind: "create", tab: "details" }` |
| `…/settings/guestlists/new/fields` | `"new"` | (normalized) | redirects to `/new` (create is details-only) |
| `…/settings/guestlists/$id` | `<uuid>` | → `"details"` | `{ kind: "edit", guestlistId, tab: "details" }` |
| `…/settings/guestlists/$id/fields` | `<uuid>` | `"fields"` | `{ kind: "edit", guestlistId, tab: "fields" }` |
| `…/settings/guestlists/<bad-id>` | `<unknown>` | — | `{ kind: "not-found" }` (no crash) |

Route file: `…/settings/guestlists/{-$guestlistId}/{-$tab}.tsx`, rendering
`<GuestlistsPage />` (no `<Outlet />`). `useParams({ strict: false })` feeds
`parseGuestlistEditorRouteState` (`modules/guestlists/lib/guestlist-route-state.ts`,
unit-tested). `navigate({ to: GUESTLIST_LIST_ROUTE_PATH, params: { workspaceSlug,
eventSlug, guestlistId, tab } })` is the single navigation target (`undefined`
clears a param). The old `settings/guestlists/index.tsx` was removed; the legacy
`events/$eventSlug/guestlists/` redirect now targets the optional-param path.

**`/new/fields` normalization** — custom fields only exist after a guestlist is
saved, so the parser collapses create+fields to create+details, and the container
issues a `replace` navigate to drop the stray `fields` segment from the URL.

---

## 2. Composition contract

`GuestlistsPage` owns `routeState`, local `search`/`filter`/`fieldDrawer`/discard
state, permission + plan/billing checks, the data hook (`useGuestlists`) +
mutations (`useGuestlistMutations`, `useCustomFieldMutations`), and the
unsaved-changes guard. It passes derived data + callbacks to `<GuestlistsView>`, a
pure presentational layer that composes the workspace via
`WorkspaceDetailLayout` — the same desktop/mobile split as Items (see
[`../items/implementation-notes.md`](../items/implementation-notes.md) §2).

Main pane topbar is page-owned via the shared dashboard `SettingsWorkspaceTopbar`
(it wraps `WorkspacePaneTopbar` with the mobile sidebar trigger and a
`Settings › Guestlists` breadcrumb; `title` + `action` stay caller-owned):
`<SettingsWorkspaceTopbar title={t("guestlists.title")} action={[usage pill][New guestlist]} />`.
The route-shell `primary` slot and shell breadcrumbs are no longer used by this surface.

---

## 3. Plan-limit behavior (preserved exactly)

Guestlists is plan-limited (unlike Items). Baseline preserved by the migration:

- **Usage pill** shows when `limit !== null` (`usage.guestlistsPerEventLimit`).
  Now rendered in the main-pane topbar `action` (hidden `< sm` to protect the
  compact mobile topbar; the limit banner still conveys the state there).
- `canCreate = canCreatePermission && !isArchived && !limitReached`.
- **Limit-reached upgrade banner** (Sparkles + "Upgrade plan" → `…/settings/billing`)
  shows when `limitReached && limit !== null`; **moved into the main/list pane**
  (was a page-top banner). Copy/action unchanged. The list pane keeps its small
  inline limit note.
- `viewOnly` / `isArchived` gate create/update/archive/restore/reorder and the
  custom-fields drawer exactly as before. Backend authorization remains
  authoritative.

---

## 4. Detail width choice

`WorkspaceSide className="w-full shrink-0 lg:max-w-xl xl:max-w-2xl"` — same
semantic caps as Items (no arbitrary `w-[…]`, no inline width). Validated side
width = **672px** (`max-w-2xl`) at 1440/1920/2560; main pane grows with the
viewport (968px @1920, 1608px @2560). The guestlist editor (name/prefix/color +
description + URL + custom-fields tab) fits comfortably at this cap, so the wider
`max-w-3xl` fallback was not needed.

---

## 5. Detail pane specifics

The detail pane keeps the rich `GuestlistDetailHeader` (name + prefix badge +
status + field count) which hosts the mobile back link, the **archive/restore
overflow menu** (`GuestlistMoreActionsMenu`, ellipsis — matching Items'
`ItemMoreActionsMenu`), and the desktop `WorkspaceCloseButton`. Details/Custom
Fields tabs are URL-driven. The body scrolls inside `WorkspacePaneBody`; the
footer (`WorkspacePaneFooter`) holds the dirty hint + Cancel + Save (archive/restore
moved out of the footer into the header menu). The **custom-fields drawer** stays a
view-level `Sheet` overlay (not in Workspace context); validated open/empty-state
on desktop and mobile (no conflict with the mobile detail pane). The active list
row uses the Items primary-tinted selection background
(`color-mix(in oklab, var(--primary) 5%, var(--surface-2))`).

---

## 6. DOM contract

| Route (desktop, ≥ 1280) | visual panes | detail (`WorkspaceSide`) |
|---|---|---|
| `/settings/guestlists` | 1 (`WorkspaceMain[data-pane="main"]`) | absent |
| `/new`, `/$id`, `/$id/fields`, invalid id | 2 | `aside[data-pane="detail"]`, 672px ≤ 680 |

Mobile (`< 1280`): every route renders **exactly one** `WorkspaceMain` —
`data-pane="main"` on the list, `data-pane="detail"` on editor routes. No
`WorkspaceSide`, no hidden duplicates. Required validation: one `<main>` per
route, zero `[data-slot="sidebar-inset"]` around the workspace, no nested panes,
close→list, dirty→discard dialog, invalid id → not-found card, no horizontal
overflow at 390/834/1440/1920/2560.

---

## 7. Mobile behavior & surface bypass

Same as Items: `WORKSPACE_DESKTOP_QUERY` splits at `min-width: 1280px`; below it the
single `WorkspaceMain` swaps `pane`/content in place and the editor's mobile back
button calls `onCloseEditor`. The leaf opts into the workspace surface via
`staticData.routeShell.surface = "workspace"`, so `DashboardLayoutFrame` drops the
`SidebarInset`/`DashboardTopbar`/`max-w-7xl` chrome and the event route renders a
bare `<Outlet />` (no archived-banner wrapper). See
[`../items/implementation-notes.md`](../items/implementation-notes.md) §6–§8 for the
shared surface + motion mechanics.

---

## 8. Shared code extracted from Items

`apps/dashboard/src/storybook/workspace-pane-assertions.ts` — domain-neutral
Storybook play-function helpers (`queryPanes`, `queryDirectPanes`,
`querySidePane`, `expectWorkspaceSideContract`, `expectWorkspaceListOnly`,
`expectWorkspaceSplit`, `expectWorkspaceMobileDetail`,
`expectWorkspaceMobileList`, `expectWorkspaceCloseButton`,
`expectSingleMain`, `expectNoNestedWorkspacePanes`, `waitForLayoutSettled`,
`DETAIL_MAX_WIDTH`). Both `ItemsView.stories.tsx` and
`GuestlistsView.stories.tsx` consume it, so direct-child pane structure, one
`<main>`, no nested panes, close affordances, and capped side width are asserted
consistently.

Other small shared pieces now used by both domains:

- `WorkspaceDetailLayout` centralizes the identical desktop split / mobile
  detail swap without hiding any domain content or behavior.
- `WorkspaceListSearchAndTabs` centralizes the repeated search + filter-tab UI
  while each domain keeps its translated labels and filter type.
- `useSortableListReorder` centralizes DnD/manual reorder state for an explicit
  reorderable subset; both Items and Guestlists pass active-only rows.
- `SettingsWorkspaceTopbar` (dashboard `components/layout`) centralizes the
  event-settings main-pane topbar — the sidebar trigger + `Settings › <title>`
  breadcrumb — leaving `title` and `action` caller-owned.

No business components or mutation/data behavior were merged.

---

## 9. Validation summary

- **Storybook** — validate affected page stories with `runsheet-storybook-mcp`
  previews/tests where the MCP endpoint is available, then run
  `pnpm --filter @runsheet/dashboard storybook:test`.
- **Playwright MCP** — live dashboard validation remains required at
  390/834/1440/1920/2560 for landmarks, pane composition, capped detail width
  (≤ 680), no nested panes, no `SidebarInset`, no overflow, row→edit,
  close→list, dirty/discard, invalid→not-found, `/new/fields`→`/new`, header
  archive menu, and the custom-fields drawer (desktop + mobile).

---

## 10. Known differences

- The page **subtitle** was dropped (breadcrumbs replace the title block, as in
  Items).
- The list route is **list-only** by default — the old auto-select-first-guestlist
  behavior was removed to match the Items workspace model; a detail pane opens only
  on row click / create / deep-link.
- Design exports under `docs/designs/event-settings-guestlists/*` predate the
  workspace layout; the implementation follows the Items workspace pattern. Flag any
  pixel-level drift here when surfaced.

---

## 11. Reuse notes

Mirror the container/view split and the route-state parser style; pick a detail
width from the semantic `max-w-*` scale; use `WorkspaceDetailLayout` for the
standard split; keep domain behavior (plan limits, custom fields,
slug/prefix sync) local to the module. Guestlist-specific names
(`GuestlistsPage`, `GuestlistDetailPanel`, `parseGuestlistEditorRouteState`,
`GuestlistMoreActionsMenu`) must not escape the guestlists module. The reusable
cross-domain surface is limited to Workspace primitives, the dashboard layout/list
helpers, the sortable reorder helper, and the Storybook pane assertions. Members,
attendees, templates, and similar master-detail surfaces can follow the same
recipe.
