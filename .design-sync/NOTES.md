# design-sync notes — @runsheet/ui

Syncs the storied `@runsheet/ui` components to claude.ai/design (project
**Runsheet UI**, `projectId` in design-sync.config.json).

Scope:
- **First sync (2026-06-18):** 16 higher-level components (`feedback/`, `forms/`,
  `data-display/`, `layout/`, `data-table/`).
- **Expansion (2026-06-18):** the shadcn primitive layer (`components/ui/`) — 20
  primitives + the `Sidebar` family + a `DashboardShell` Sidebar story → 37.
- **Expansion 2 (2026-06-18):** the remaining 9 primitives — `Accordion`,
  `Breadcrumb`, `Calendar`, `Combobox`, `Empty`, `InputGroup`, `Kbd`, `Sheet`,
  `Table`. Total: **46 components**. ALL 30 `components/ui` primitives now have
  stories. Stories were AUTHORED (`components/ui/*.stories.tsx`, titled
  `UI/Primitives/*`); they double as repo test coverage.
- **Expansion 3 (2026-06-18):** two NEW layout components authored in
  `@runsheet/ui/components/layout/` — `AuthLayout` (+ `AuthCard`, `BrandMark`)
  and `AppShell` (Sidebar + inset). Copy-as-prop ports of the app's
  i18n-coupled auth shell (`apps/dashboard/modules/auth`), so the DS layer stays
  copy/router-agnostic; the auth tokens (`--container-auth-md/-wide`,
  `--radius-auth-card`, `bg-auth-page`, `shadow-card-auth`, `--animate-fade-up`)
  already live in `@runsheet/ui`. Total: **48 components**. `AppShell` uses
  `cfg.overrides.AppShell.cardMode "single"` at `1280x720` (NO skip — it renders
  in-root, no portal) so the full-width shell isn't cramped in a grid card.
- **Expansion 4 (2026-06-18):** four NEW presentational primitives for the
  order-portal / check-in / template-editor surfaces (all placeholders today),
  authored copy-as-prop in `@runsheet/ui`: `Stepper` (`data-display/`, wizard/
  checkout progress), `QuantityStepper` (`forms/`, controlled −/value/+ extracted
  from the attendee allocation cell), `SummaryPanel` (+`SummaryRow/Divider/Total`,
  `layout/`, line-items→total), and `ReorderableList` (+`ReorderableItem`,
  `DragHandle`, `layout/`, presentational shell — NO drag engine; consumers wire
  `@dnd-kit` at the call site). Total: **52 components**. All four graded `match`
  (QuantityStepper/Default `close` — its play() increments to 3 while the static
  preview shows the initial 2; component renders correctly). No overrides needed
  (none portal). `ReorderableList` dragging state uses `border-border-3
  bg-surface-2`, NOT a shadow (v2.5 §12).
- **Expansion 5 (2026-06-18):** the reused inline-edit + tab/segment layer, plus
  a "designed" DataTable view. Six NEW components: `InlineEditableText`,
  `InlineEditableSelect`, `InlineEditableValue` (`forms/`, copy-as-prop ports of
  the dashboard `components/inline-edit` family — i18n keys and `@/lib/app-error`
  stripped: the validator returns a ready `error` MESSAGE not a key, commit
  failures map via `mapCommitError`/`commitErrorMessage`, `editLabel`/`savingLabel`
  are props; the pure state machine lives at `packages/ui/src/lib/inline-edit.ts`
  + `inline-edit-display.ts`, the hook at `components/forms/use-inline-edit.ts`,
  shared shell at `components/forms/inline-edit-shell.tsx`+`inline-edit-trigger.tsx`),
  `SegmentedControl` (`forms/`, exclusive toggle), `TabCountBadge` + `TabNav`
  (`data-display/`, icon-led tabs w/ counts + orientation). Total: **58
  components**. NO new component for the data table — instead a NEW story
  `data-table/data-table-designed.stories.tsx` (`DataTableDesigned` → titleMap →
  `DataTable`) composes the primitive's Toolbar/SearchInput/Tabs/ActiveFilters/
  FilterChip + a checkbox column + grouped selectable rows into the real attendee
  table; DataTable was re-graded (8 stories, `--max-stories` raised to capture it).
  Play-driven `close` grades: InlineEditableText/Default, InlineEditableValue/Title,
  SegmentedControl/Default (the play mutates state → storybook captures the
  post-interaction render; the component is correct). Ports are COPIES — the app
  keeps its i18n-coupled inline-edit; app call sites untouched.
- **Expansion 6 (2026-06-19):** `ToggleChip` (`forms/`) — multi-select toggle
  chip (checkbox square + optional mono-uppercase eyebrow + label, filled
  brand-soft when selected), copy-as-prop port of the dashboard `DateChip`
  (`event-date-selector.tsx`). For the attendee "Attending dates" row; compose
  several in a flex-wrap row (the `AttendingDates` story reproduces it). Distinct
  from `SegmentedControl` (exclusive). Only the chip was promoted — the >5-date
  search grid + autosave selector stays app-specific. Total: **59 components**.
  `Selected` story grades `close` (play() toggles it → storybook captures the
  off state; component is correct).
- **NOT synced — the real app shell** (`apps/dashboard` `SidebarNav`,
  `WorkspaceSwitcher`, `DashboardTopbar`): investigated and rejected. They need a
  live `RouterContextProvider` + `UrqlProvider` + `WorkspaceProvider` + i18n (the
  `AppStoryProvider` chain) that can't exist in the design canvas, and a
  claude.ai/design project has one bundle / one runtime. The bundleable
  dashboard-layout equivalent is the `Sidebar` family + `DashboardShell` story +
  the Workspace panes.

## Repo shape (why the setup is non-default)

- **`@runsheet/ui` is source-only** — no `dist`, no build script, only
  subpath-wildcard exports. So there is no barrel to bundle:
  `.design-sync/ds-entry.tsx` is a hand-written barrel re-exporting every value
  the stories compose, passed to the converter via `--entry` (`cfg.entry`).
  esbuild compiles it straight from `packages/ui/src/**` TS source.
- **The Storybook lives in `apps/dashboard`** and mixes 151 dashboard app
  stories with the `@runsheet/ui` stories. We do NOT use it directly. Instead
  `.design-sync/sb-config/` is a scoped Storybook config that globs ONLY the
  `@runsheet/ui` stories — this keeps the converter's component list to our 17
  and keeps dashboard app components out.
- **The scoped preview re-exports the dashboard preview** (`sb-config/preview.tsx`).
  An earlier minimal preview (just CSS) broke EVERY story at runtime
  (`jH[e] is not a function`): the re-exported base `addons` include
  `msw-storybook-addon`, whose `mswLoader` runs for every story but throws
  unless `initialize()` was called — which the real preview does. Re-exporting
  it also wires the theme decorator and `withAppProviders` (a no-op for
  `@runsheet/ui` stories — they never set `parameters.app`; the package boundary
  forbids router/i18n/urql). Consequence: the converter's decorator-bundle step
  fails with ~16 esbuild errors (it can't bundle the app-code/CSS imports) —
  that is EXPECTED and non-fatal. These components need no provider, so the
  compiled previews render the component directly; `cfg.provider` stays unset.
- **CSS is Tailwind v4**, entry `packages/ui/src/styles.css` (tailwind + tokens
  + `@fontsource-variable/inter` + `@fontsource-variable/jetbrains-mono` +
  `@source` scanning). No precompiled CSS exists, so we rely on the converter's
  `[CSS_FROM_STORYBOOK]` scrape of the reference build. Do NOT set `cfg.cssEntry`
  to the raw `styles.css` (it's a Tailwind source file, not compiled CSS).

## The bundle entry contract

`.design-sync/ds-entry.tsx` MUST list every value a story imports — the storied
components AND the shadcn primitives composed in stories (`Button`, `Badge`,
`Input`, `Switch`, `SidebarProvider`). The converter redirects a story's
relative imports to `window.RunsheetUI.*`; a missing export breaks that cell.
When a story adds/changes an import, update the barrel.

## Component-specific decisions (from the first sync)

- **ConfirmDialog — portal, oracle-unverifiable.** Renders an open base-ui
  `Dialog` into a portal (`position:fixed`), so #storybook-root is empty and the
  compare oracle flags every story `sb-error` ("no storybook root content"); the
  grid card also collapsed to 0px. Resolution: `cfg.overrides.ConfirmDialog` =
  `cardMode:"single"` + an **owned preview** (`.design-sync/previews/ConfirmDialog.tsx`)
  that mounts the dialog in a sized `position:relative` container so the single
  card captures it (verified visually — a clean destructive "Delete workspace"
  modal). All 7 storybook story ids are `skip`ped (they can't render statically
  on the reference side); the component is verified by its own card render, not
  the compare. If upstream adds/renames ConfirmDialog stories, update the skip
  list and the owned preview.
- **PaymentCardBrandIcon — host-provided assets.** Renders
  `<img src="/icons/cards/<brand>.svg">` from an absolute path served by the host
  (assets live in `apps/dashboard/public/icons/cards`, NOT in the DS bundle — the
  converter warns images 404). Both reference and preview show the identical
  browser broken-image fallback; graded `close` with notes. The component markup
  is correct; brand icons require host asset provisioning, not fixable here.
- **Play-function `close` grades**: `ColorPicker/Interactive` and
  `DatePicker/Empty` — storybook ran the story's `play` (userEvent), so the
  reference shows a post-interaction state the static preview can't reproduce.
  Graded `close`; the component renders correctly.

## Primitives + overlays (the components/ui layer)

- **The barrel `export *`s every `components/ui/*` module** (ds-entry.tsx +
  ui-shim/index.d.ts), so all 30 primitives + their sub-parts are on the global;
  only the storied ~20 get cards. If a NEW primitive story imports a sibling not
  yet exported, add its `export *` line to both files.
- **Overlay primitives portal their open content** (Dialog, DropdownMenu,
  Popover, Tooltip, Combobox, Sheet — same as ConfirmDialog). Each has: `cfg.overrides.<Name>`
  `cardMode:"single"` + `viewport` + `skip` of ALL its storybook story ids, AND
  an owned preview (`.design-sync/previews/<Name>.tsx`) that mounts the OPEN
  overlay in a sized `position:relative` container so the single card captures
  it. They're verified by their own card render (the storybook reference can't
  be compared — portal → root empty). If upstream renames/adds overlay stories,
  update the skip id lists.
- **`Select`** keeps its closed-trigger stories graded normally; only its `Open`
  story (`ui-primitives-select--open`) is skipped (portal menu).
- **Owned previews import the component via the RELATIVE source path**
  (`../../packages/ui/src/components/ui/<name>`), which `cfg.storyImports.shim`
  redirects to the global — a bare `@runsheet/ui/...` specifier does NOT resolve
  in the preview-compile context.

## Re-sync risks (watch-list)

- **Barrel drift**: if upstream renames a component or a story adds a new
  primitive import, `ds-entry.tsx` (and `ui-shim/index.d.ts`) goes stale → that
  preview breaks or a name drops off the global. Re-grep story imports on re-sync.
- **importPath resolution depends on the nested reference dir.** The reference
  MUST be built to `.design-sync/ref/sb-reference` (two levels deep) so the
  converter resolves the `../../packages/ui/...` importPaths storybook emits.
  Do NOT move it to `.design-sync/sb-reference` and do NOT rewrite importPaths
  (rewriting breaks storybook's own runtime importFn → every story sb-errors).
- **Reference build must run from cwd=apps/dashboard** (prepare.sh does this).
  Building from elsewhere breaks `storybook/internal/*` resolution.
- **addon resolution**: storybook can't resolve the dashboard's addon strings
  from `.design-sync/sb-config` (they're skipped with warnings). Harmless — the
  re-exported preview wires msw `initialize()` + `mswLoader` + theme at runtime.
  Do NOT re-add `@storybook/addon-vitest`-style addons expecting them to load.
- **Fonts**: Inter/JetBrains ship via `@fontsource-variable/*`, harvested from
  the storybook build's compiled CSS. If validate prints `[FONT_MISSING]`, point
  `cfg.extraFonts` at those packages' CSS — the compare oracle CANNOT catch a
  font fallback (both panels fall back the same).
- **`.d.ts` are tsc-emitted into `.design-sync/ui-shim/d/`** by prepare.sh (the
  package ships none). Story-file type errors during emit are non-blocking. If a
  component's props come out wrong, check the emit, or use `cfg.dtsPropsFor`.
- **`[TOKENS_MISSING]`** (6 vars: `--accordion-panel-height`, `--skeleton-width`,
  `--guestlist-color`, `--item-color`, `--it-color`, `--tw`) is expected — these
  are set at runtime via inline style/JS, not in a shipped stylesheet. Non-blocking.
