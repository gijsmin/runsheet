# Workspace layout

Reference for dashboard pages that use a master-detail workspace: items,
guestlists, members, roles and permissions, attendees, templates, check-in, and
other settings/productivity surfaces with a detail view.

## Semantic model

```txt
SidebarProvider
  Sidebar
  WorkspaceRoot          // <div> — transparent layout container, not a landmark
    WorkspaceMain        // <main> — the single landmark (the primary pane)
    WorkspaceSide?       // <aside> — optional desktop detail pane (complementary)
```

```html
<!-- desktop list -->   <div data-component="WorkspaceRoot"><main data-component="WorkspaceMain" data-pane="main">…</main></div>
<!-- desktop detail --> <div data-component="WorkspaceRoot"><main … data-pane="main">…</main><aside data-component="WorkspaceSide" data-pane="detail">…</aside></div>
<!-- mobile list -->    <div data-component="WorkspaceRoot"><main … data-pane="main">…</main></div>
<!-- mobile detail -->  <div data-component="WorkspaceRoot"><main … data-pane="detail">…</main></div>
```

There is exactly **one `<main>` landmark** on every route. On mobile, the detail
editor *is* the primary content, so it renders as `WorkspaceMain[data-pane="detail"]`
rather than an `<aside>`. `WorkspaceMain` and `WorkspaceSide` share the same
SidebarInset-like surface: `bg-sidebar-inset`, `border-sidebar-inset-border`,
`shadow-sidebar-inset`, and rounded desktop corners. `WorkspaceRoot` is
transparent (`bg-sidebar`) with gutters between panes so they read as floating
canvases over a grey background. No nested panes.

## Route shell contract

Routes that own their full canvas opt out of the default dashboard inset by
declaring:

```ts
staticData: { routeShell: { surface: "workspace" } }
```

The resolved `routeShell.surface === "workspace"` makes `DashboardLayoutFrame`
render `{sidebarNode}{children}` with **no `SidebarInset`**, so the page's
`WorkspaceRoot` (a `<div>`) sits as a flex sibling of the sidebar and
`WorkspaceMain` becomes the only `<main>`.

## Shared UI contract (`@runsheet/ui/components/layout/workspace*`)

- `WorkspaceRoot` `{ children; className? }` — `<div>` flex row (stacked on
  mobile); owns the `AnimatePresence` boundary, keyed by the
  `WORKSPACE_DESKTOP_QUERY` breakpoint so crossing it remounts presence cleanly.
- `WorkspaceMain` `{ pane?: "main" | "detail"; children; className? }` — the
  `<main>`. Pages pass `className="flex-1"`; `pane="detail"` only on mobile detail.
- `WorkspaceSide` `{ children; className? }` — desktop detail `<aside>` that opens
  by animating its own `width` (0 ↔ auto) plus opacity, so the sibling `flex-1`
  main pane resizes in lockstep instead of snapping narrow first (reduced-motion →
  instant). The aside clips a fixed-width inner surface (`overflow-hidden`) so the
  content never squishes mid-reveal; the page passes that fixed width via
  `className`, for example `w-[36rem] xl:w-[42rem]` (a fixed `w-*`, not
  `w-full`/`max-w-*`, so the animated width is measurable).
- `WorkspacePaneBody` — the only scrolling region (keeps topbars/footers pinned).
- `WorkspacePaneFooter` — pinned footer band (e.g. a detail action bar).
- `WorkspacePaneTopbar` `{ breadcrumbs?; title?; action?; onClose?; closeLabel?;
  showSidebarTrigger?; sidebarTriggerLabel?; className? }` — shared by both panes;
  the page owns its content (breadcrumbs + action; `t(…)` copy passed in).
- `WorkspaceBreadcrumbs` — router-free, max two crumbs (type-enforced).
- `WorkspaceCloseButton` — close affordance with a stable `data-component`.

## Responsibilities

The UI package owns pane primitives, pane surfaces, and motion. Dashboard
consumers that need the standard master-detail behavior should use
`WorkspaceDetailLayout`, which centralizes the desktop/mobile pane branching
while leaving all pane content domain-owned. Domain modules own route parsing,
data loading, permissions, copy, forms, empty states, and destructive actions.
Copy is always a prop — the UI package never imports the router or i18n.

## Desktop and mobile

`WorkspaceDetailLayout` reads `useMediaQuery(WORKSPACE_DESKTOP_QUERY)`
(`min-width: 1280px` — 1024 left the list pane unusably narrow once the sidebar +
detail were placed). Desktop renders `WorkspaceMain` (+ optional
`WorkspaceSide`). Mobile renders exactly one pane: a single `WorkspaceMain` whose
`pane`/content swaps in place (no `WorkspaceSide`, no hidden duplicate DOM). Keys
are load-bearing: `WorkspaceMain key="main"` and a constant
`WorkspaceSide key="detail"` (never fold the selected id/tab into the key, or the
reveal replays on every selection).

## Motion

`@runsheet/ui/motion/transitions` exports `PANE_REVEAL_DURATION_MS` and
`paneRevealTransition`; `@runsheet/ui/motion/variants` exports
`paneRevealVariants` (`width` 0 ↔ auto + opacity). The detail pane animates its
own width while its fixed-width content is clipped, so the `flex-1` main pane
resizes in lockstep and the two panes move together. `AnimatePresence
initial={false}` suppresses the enter for a detail pane present on first render
(deep links); later opens animate. Reduced motion collapses the duration to zero.

## Reuse guidance

Attendees, templates, and check-in should follow the Items/Guestlists split: a
container owns fetching/permissions/URL state and a presentational view passes a
main pane and detail pane into `WorkspaceDetailLayout`. Items, Guestlists,
Members, and Roles & permissions are already migrated — the role detail pane also
hosts the route-driven create/duplicate flows (not a `Sheet`). Pick a fixed
detail width from the Tailwind scale; those surfaces use `w-[36rem] xl:w-[42rem]`,
and wider editor/preview domains may choose a larger fixed `w-[…]` when the design
requires it. Domain detail panes may use a rich custom header (like Items'
`ItemEditorHeader`, or Members' `MemberDrawerHeader`, both with
`WorkspaceCloseButton`) or the generic `WorkspacePaneTopbar`. Detail panes that
edit (Roles overview/permissions, role create) pin their save/action bar with
`WorkspacePaneFooter` rather than a viewport-anchored `fixed` bar.

### Workspace members

Workspace members follow the split with two specifics. It is a workspace-level
page (`/$workspaceSlug/members`, sidebar section `members`), not an
event-settings surface, so the main pane composes `WorkspacePaneTopbar` directly
— a single page-owned `Members` breadcrumb plus the invite action — rather than
`SettingsWorkspaceTopbar`. The main pane is a full-width collection
(`DataTable variant="full"`) inside `WorkspacePaneBody`, and the detail pane is
the route-driven member/invitation editor (path segments parsed by
`parseMembersDrawerRoute`): a `MemberDrawerHeader` with a `WorkspaceCloseButton`,
the Details/Activity tab strip, and the role / event-access / danger-zone
sections, rendered in `WorkspaceSide` on desktop and as the `WorkspaceMain`
detail pane on mobile.

Other low-risk reusable pieces:

- `WorkspaceListSearchAndTabs` for list panes with the same search + status-tab
  shape. Domains still own translated labels and filter types.
- `useSortableListReorder` for DnD/manual reordering when a page can provide the
  reorderable subset explicitly (for example active-only rows).
- `SettingsWorkspaceTopbar` (dashboard `components/layout`) for the main pane of an
  event-settings surface — wraps `WorkspacePaneTopbar` with the sidebar trigger and a
  `Settings › <title>` breadcrumb, leaving `title` + `action` caller-owned.
- `storybook/workspace-pane-assertions.ts` for page-level Storybook play
  assertions covering pane counts, direct children, one `<main>`, no nested
  panes, close buttons, and capped side width.

## Verification

- Storybook (`UI/Layout/WorkspaceRoot`, `UI/Layout/WorkspaceTopbar`, and the page-level
  `Dashboard/Items/ItemsView` and `Dashboard/Guestlists/GuestlistsView` stories)
  assert pane counts, the direct-child `<main>`/`<aside>` structure, a single
  `<main>`, no nested panes, close buttons where expected, and the capped detail
  width. Use `runsheet-storybook-mcp` previews/tests where available, plus the native
  dashboard `storybook:test` command.
- Playwright MCP against the real routes asserts the same plus: no `SidebarInset`
  wrapper, grey gutters between panes, close/dirty flows, and no horizontal
  overflow on mobile.
