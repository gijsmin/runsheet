# Items workspace consumer notes

Reference for what landed in the Settings → Items migration to the URL-driven
`Workspace` layout. Reusable layout guidance lives in
[`../workspace.md`](../workspace.md); this document records the item-specific
route, validation, and acceptance details.

---

## 1. Final path-route contract

The items module uses a single TanStack file-based **optional path-param leaf**
matching every URL variation. The same `ItemListPage` React instance stays
mounted across all five URLs — the precondition for animated open/close of the
detail pane.

| Route | `itemId` | `tab` | Resolved state |
|---|---|---|---|
| `…/settings/items` | undefined | undefined | `{ kind: "list" }` |
| `…/settings/items/new` | `"new"` | → `"details"` | `{ kind: "create", tab: "details" }` |
| `…/settings/items/new/rules` | `"new"` | `"rules"` | `{ kind: "create", tab: "rules" }` |
| `…/settings/items/$itemId` | `<uuid>` | → `"details"` | `{ kind: "edit", itemId, tab: "details" }` |
| `…/settings/items/$itemId/rules` | `<uuid>` | `"rules"` | `{ kind: "edit", itemId, tab: "rules" }` |

Route file: `…/settings/items/{-$itemId}/{-$tab}.tsx`, rendering `<ItemListPage />`
only (no `<Outlet />`). `useParams({ strict: false })` feeds
`parseItemEditorRouteState` (`modules/items/lib/item-route-state.ts`).
`navigate({ to: ITEM_LIST_ROUTE_PATH, params: { workspaceSlug, eventSlug, itemId, tab } })`
is the single navigation target. The route contract is unchanged by this migration.

---

## 2. Composition contract

`ItemListPage` owns `routeState`, local `search`/`filter` state (preserved across
URL nav because the instance stays mounted), permission checks, the data hook
(`useEventItemsQuery`) + mutations (`useItemMutations`), and the unsaved-changes
guard. It passes derived data + callbacks to `<ItemsView>`, a pure presentational
layer that composes the workspace via the shared dashboard
`WorkspaceDetailLayout`:

- **Desktop** — `<WorkspaceMain key="main" pane="main" className="flex-1">`
  (topbar + list) and, when an item is selected/created,
  `<WorkspaceSide key="detail" className="w-full shrink-0 lg:max-w-xl xl:max-w-2xl">`
  (the editor).
- **Mobile** — a single `<WorkspaceMain key="main" pane={detailActive ? "detail" : "main"} className="flex-1">`
  whose content swaps in place (no `WorkspaceSide`, no hidden duplicate DOM).

The main pane topbar is page-owned via the shared dashboard `SettingsWorkspaceTopbar` (it wraps `WorkspacePaneTopbar` with the mobile sidebar trigger and a `Settings › Items` breadcrumb; `title` + `action` stay caller-owned): `<SettingsWorkspaceTopbar title={t("items.title")} action={<New item button>} />`. The route-shell `primary` slot / route-shell breadcrumbs are no longer used by this surface.

---

## 3. Shared `Workspace` API

Lives in `@runsheet/ui/components/layout/workspace` and `…/workspace-topbar`;
item-agnostic. See [`../workspace.md`](../workspace.md) for the full contract.
`WorkspaceRoot` is a transparent `<div>`; `WorkspaceMain` is the single `<main>`;
`WorkspaceSide` is the desktop detail `<aside>`. `WorkspacePaneTopbar` /
`WorkspacePaneBody` / `WorkspacePaneFooter` are shared by both panes. Items' detail
pane keeps a rich custom header (`ItemEditorHeader`) that uses
`WorkspaceCloseButton`; its action bar (`ItemActionBar`) renders inside
`WorkspacePaneFooter`.

---

## 4. Items width choice

The detail width is page-owned via `className`:
`WorkspaceSide className="w-full shrink-0 lg:max-w-xl xl:max-w-2xl"`.
The split itself only starts at 1280 (see §7); below that the editor is a
full-width single pane. `WorkspaceSide` hardcodes no item-specific width and
stays generic (no `variant="items"`, no item CSS variables). Other surfaces
should choose semantic `max-w-*` caps from the Tailwind scale.

---

## 5. DOM contract (validated)

| Route (desktop, ≥ 1280) | visual panes | detail (`WorkspaceSide`) |
|---|---|---|
| `/settings/items` | 1 (`WorkspaceMain[data-pane="main"]`) | absent |
| `/items/new`, `/new/rules`, `/$itemId`, `/$itemId/rules` | 2 | `aside[data-pane="detail"]`, ≤ 680px (`lg:max-w-xl` / `xl:max-w-2xl` + fudge) |

Mobile (`< split`): every route renders **exactly one** `WorkspaceMain` —
`data-pane="main"` on the list, `data-pane="detail"` on editor routes. No
`WorkspaceSide`, no hidden duplicates.

Structural invariants to verify via Playwright MCP + Storybook `play`:
- `WorkspaceRoot` is a `<div>` (not a landmark), a direct child of the
  `SidebarProvider` `sidebar-wrapper`, sibling of the sidebar.
- `WorkspaceMain` (the `<main>`) and `WorkspaceSide` (`<aside>`) are **direct
  children** of `WorkspaceRoot` (`> main[data-pane="main"]`, `> aside[data-pane="detail"]`), at rest and during the exit slide.
- Exactly **one `<main>`** on every route; **zero `[data-slot="sidebar-inset"]`**.
- No nested panes (`[data-pane] [data-pane]` count 0).
- Main pane topbar present exactly once; the create action lives there (no
  route-shell primary-slot button).
- Detail pane has a `WorkspaceCloseButton`; it navigates back to `/settings/items`
  and honors the dirty→discard dialog.
- Grey gutters: `WorkspaceRoot` `bg-sidebar` with 12px padding + 12px gap; panes
  use the SidebarInset-like `bg-sidebar-inset` rounded surface — no single white
  container wraps both.
- Main pane width grows with the viewport while the detail stays capped by
  `lg:max-w-xl` / `xl:max-w-2xl`. No horizontal overflow at 390/834.

Storybook coverage: `UI/Layout/WorkspaceRoot`, `UI/Layout/WorkspaceTopbar`,
`Dashboard/Layout/WorkspaceDetailLayout`, and the page-level
`Dashboard/Items/ItemsView` contract stories (`play` assertions).

---

## 6. Route-shell surface bypass

`RouteShellConfig.surface?: "default" | "workspace"` lets a route opt out of the
default `<SidebarInset>` chrome (`resolveRouteShell` takes the deepest declared
value, default `"default"`). When `surface === "workspace"`,
`DashboardLayoutFrame` renders `{sidebarNode}{children}` — no `SidebarInset`, no
`DashboardTopbar`, no `max-w-7xl` wrapper — so the page's `WorkspaceRoot` sits as a
flex sibling of the sidebar and `WorkspaceMain` is the only `<main>`. The event
route (`events/$eventSlug/route.tsx`) skips its archived-banner spacing wrapper for
this surface and renders a bare `<Outlet />`. The items leaf opts in via
`staticData.routeShell.surface = "workspace"` and keeps `title` for the document
title (topbar breadcrumbs are page-owned).

---

## 7. Mobile behavior

`WorkspaceDetailLayout` uses `useMediaQuery(WORKSPACE_DESKTOP_QUERY)`
(`@runsheet/ui/hooks/use-media-query`) to drive the split at
**`min-width: 1280px`**. 1024 was rejected: with the ~244px sidebar + a capped
detail pane the list pane measured ~168px (unusable), so the split waits for 1280
(list ≈ 424px there) and the editor is a full-width single pane below it. The hook
seeds synchronously from `matchMedia` (guarded by `typeof window`) so a desktop
deep-link paints the split immediately (no mobile-first flash). Below the split,
the single `WorkspaceMain` swaps its `pane`/content in place; the editor's mobile
back button calls the same `onCloseEditor`. `WorkspaceRoot` keys its
`AnimatePresence` by the breakpoint so a desktop detail mid-exit can never overlap
the mobile pane on resize.

---

## 8. Editor reveal animation (motion-based)

The detail `WorkspaceSide` opens with transform + opacity. Primitives:
`@runsheet/ui/motion/react` (`AnimatePresence`, `motion`, `useReducedMotion`),
`…/motion/transitions` (`PANE_REVEAL_DURATION_MS` = 200,
`paneRevealTransition`), and `…/motion/variants` (`paneRevealVariants` =
opacity + `x`). The `motion.aside` itself carries `data-component="WorkspaceSide"`,
`data-pane="detail"`, the SidebarInset-like surface classes, and the caller's
semantic width cap. There is no hidden inner pane wrapper and no width animation.

`AnimatePresence` lives **inside** `WorkspaceRoot`, directly wrapping the keyed pane
children (`key="main"` / `key="detail"`). `initial={false}` suppresses the enter for
a detail pane present on first render (deep links); later opens animate. The key is
by **role** (`"detail"`), never the selected id/tab, so switching item or tab
reconciles in place without replaying the slide. `prefers-reduced-motion: reduce`
collapses the reveal to instant via `useReducedMotion`.

---

## 9. MCP validation summary

- **Storybook**: validate with `runsheet-storybook-mcp` list/preview/run-story-tests
  plus `pnpm --filter @runsheet/dashboard storybook:test`.
- **Playwright**: validate with Playwright MCP on the live dashboard at 390, 834,
  1440, 1920, and 2560. Required assertions: one `<main>`, no Items
  `SidebarInset`, correct pane composition by viewport, no nested panes, capped
  detail width, no horizontal overflow, grey gutters, close navigation, dirty
  discard, and console health.

---

## 10. Known visual differences from design exports

The implementation matches the design intent (master-detail with capped semantic
detail width, grey gutters, status-first density per v2.5). Detail width is
recorded as semantic Tailwind caps (`lg:max-w-xl` / `xl:max-w-2xl`), not a bare
pixel value or arbitrary width. Any pixel-level drift from the PNGs under
`docs/designs/items/*` should be flagged here when surfaced; see
[`validation-map.md`](validation-map.md) for the per-export mapping.

---

## 11. Reuse notes

Use [`../workspace.md`](../workspace.md) for reusable guidance. When adapting to
another settings domain, copy the container/view split and route-state parser style
from Items, pass main/detail content into `WorkspaceDetailLayout`, pick a detail
width from the semantic scale, and keep domain behavior local to the module. The
shared `WorkspaceListSearchAndTabs` and `useSortableListReorder` helpers are safe
to reuse when the surface has the same search/filter or explicit reorderable-subset
shape. Items-specific names (`ItemListPage`, `ItemEditorPanel`,
`parseItemEditorRouteState`) must not escape the items module.
