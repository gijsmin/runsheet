# Frontend UI Migration Plan

> Phased plan for moving genuinely reusable UI from [`apps/dashboard`](../../apps/dashboard) into the design-system package [`packages/ui`](../../packages/ui), and for tightening Storybook usage and package boundaries. This is a planning document — no component moves should happen as a direct result of merging it.

Companion reading: [`packages/ui/CLAUDE.md`](../../packages/ui/CLAUDE.md), [`apps/dashboard/CLAUDE.md`](../../apps/dashboard/CLAUDE.md), [`docs/dev/operating-manual.md`](operating-manual.md), [`docs/designs/design-system.md`](../designs/design-system.md).

---

## 1. Executive Summary

The desired end state:

- **`packages/ui` is the design-system and reusable UI package.** Visual primitives only. No GraphQL, no router, no app context, no permissions logic, no workspace/event semantics, no `@runsheet/i18n` calls.
- **`apps/dashboard` owns product composition.** Routes, GraphQL hooks, permission-aware wrappers, workspace/event context, feature flows, translated copy, and the app shell stay in the dashboard.
- **Storybook is the visual state catalog, the UI contract surface, and the regression safety net.** It runs from `apps/dashboard/.storybook/` today and renders both dashboard and `@runsheet/ui` stories. Strict coverage applies only to direct children of `packages/ui/src/components/`; everything else is advisory.
- **Promotion is pull-based.** A component moves to `packages/ui` only when two real consumers (or one consumer plus a clearly app-agnostic shape) justify the move. "Stateless" alone is not a reason.

The migration is phased so that no batch ships a hidden architectural change, no batch crosses the i18n / router / context boundary into `packages/ui`, and every batch leaves the boundary and coverage scripts green.

---

## 2. Current State Audit

All facts verified against the working tree as of writing.

### 2.1 Workspaces, tooling, and quality scripts

- Monorepo: pnpm 11.3.0 + Turbo, workspaces declared in [`pnpm-workspace.yaml`](../../pnpm-workspace.yaml) (`apps/*`, `packages/*`).
- Linter/formatter: Biome 2.4.x ([`biome.json`](../../biome.json)). No ESLint and no import-boundary plugin. Cross-package boundary enforcement is provided by the two custom scripts below.
- Root scripts ([`package.json`](../../package.json)):
  - `pnpm typecheck` → `turbo run typecheck`
  - `pnpm lint` → `turbo run lint`
  - `pnpm test` → `pnpm test:unit` → `turbo run test`
  - `pnpm check:storybook-boundaries` → [`scripts/check-storybook-boundaries.mjs`](../../scripts/check-storybook-boundaries.mjs)
  - `pnpm check:storybook-coverage` → [`scripts/check-storybook-coverage.mjs`](../../scripts/check-storybook-coverage.mjs)
  - `pnpm verify` → `codegen:check && db:check && typecheck && lint && test:all && build` (the full pre-merge gate)

### 2.2 `packages/ui` (verified)

Directory layout under [`packages/ui/src/`](../../packages/ui/src/):

- [`components/`](../../packages/ui/src/components/) — 9 v2.5/shared components, each with a colocated `.stories.tsx`:
  - `alert-message`, `colorpicker`, `datepicker`, `empty-state-card`, `image-placeholder`, `payment-card-brand-icon`, `settings-panel`, `status-badge`, `status-circle`.
- [`components/ui/`](../../packages/ui/src/components/ui/) — **30 shadcn primitives** (no colocated stories; outside strict coverage scope).
- [`data-table/`](../../packages/ui/src/data-table/) — generic data-table shell with `components/`, `hooks/`, `lib/types.ts`.
- [`hooks/`](../../packages/ui/src/hooks/) — `use-mobile.ts`.
- [`lib/`](../../packages/ui/src/lib/) — `seed.ts` (deterministic color seeding), `utils.ts` (the `cn` helper).
- [`styles.css`](../../packages/ui/src/styles.css), [`animations.css`](../../packages/ui/src/animations.css) — v2.5 + Linear-dark token surface.

Package metadata ([`packages/ui/package.json`](../../packages/ui/package.json)):

- Dependencies: `@base-ui/react`, font packs, `class-variance-authority`, `clsx`, `date-fns`, `lucide-react`, `react-day-picker`, `tailwind-merge`, `tw-animate-css`.
- Peer: `react@^19.2.6`, `react-dom@^19.2.6`.
- **No dependency on** `@tanstack/react-router`, `urql`, `gql.tada`, `graphql`, `@runsheet/i18n`, `react-hook-form`, `@dnd-kit/*`, or anything from `apps/dashboard`.
- Exports map explicitly **nulls** `./components/*.stories` and `./components/*.stories.tsx` so consumers cannot deep-import story files.
- Scripts: `typecheck`, `lint` (runs `check:storybook-boundaries` then `biome lint`), `lint:fix`. Test script is `echo "(no tests in @runsheet/ui)"` — there are no unit tests in `packages/ui`.
- No `packages/ui/.storybook/` exists.

### 2.3 `apps/dashboard` (verified)

Relevant dependencies ([`apps/dashboard/package.json`](../../apps/dashboard/package.json)):

- Workspace packages: `@runsheet/i18n`, `@runsheet/ui`, `@runsheet/validation`.
- Router: `@tanstack/react-router` (+ `@tanstack/router-cli`, `@tanstack/router-plugin`).
- GraphQL stack: `urql`, `@urql/exchange-auth`, `@urql/exchange-graphcache`, `gql.tada`, `graphql`.
- Forms: `react-hook-form`, `@hookform/resolvers`.
- DnD: `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`.
- Storybook: 10.4.1 plus `msw`, `msw-storybook-addon`, `@storybook/addon-{a11y,docs,themes,vitest}`.

Relevant scripts:

- `pnpm typecheck` → `gql.tada check` + `tsc -p tsconfig.json --noEmit` + `tsc -p tsconfig.tools.json --noEmit` with 6 GB heap.
- `pnpm lint` → `pnpm check:storybook-boundaries && biome lint .`.
- `pnpm test` → `pnpm check:test-policy && vitest run --config vitest.config.ts`.
- `pnpm storybook` (port 6006), `pnpm storybook:build`, `pnpm storybook:test` (Vitest browser runner).
- `pnpm check:test-policy` → [`apps/dashboard/scripts/check-test-policy.mjs`](../../apps/dashboard/scripts/check-test-policy.mjs) enforces: no `*.test.tsx`, no `@testing-library/`, no `jsdom`, no `render(`, no `renderToStaticMarkup(`.

Dashboard `src/` top-level layout (verified):

- [`app/`](../../apps/dashboard/src/app/) — providers, bootstrap, app wiring.
- [`routes/`](../../apps/dashboard/src/routes/) — TanStack file routes; the generated [`src/routeTree.gen.ts`](../../apps/dashboard/src/routeTree.gen.ts) is committed.
- [`modules/`](../../apps/dashboard/src/modules/) — domain modules: `account`, `auth`, `events`, `files`, `guestlists`, `invite`, `items`, `workspaces` (with `access`, `activity`, `api`, `billing`, `components`, `context`, `invitations`, `lib`, `members`, `roles`, `settings`).
- [`components/`](../../apps/dashboard/src/components/) — shared app components (audited in §5).
- [`graphql/`](../../apps/dashboard/src/graphql/) — `gql.tada` fragments, queries, mutations.
- [`lib/`](../../apps/dashboard/src/lib/) — cross-cutting browser helpers.
- [`storybook/`](../../apps/dashboard/src/storybook/) — Storybook-only support: `decorators/`, `mocks/`, `utils/`, `types.ts`.

### 2.4 Storybook setup (verified)

[`apps/dashboard/.storybook/main.ts`](../../apps/dashboard/.storybook/main.ts):

- `stories` glob covers `../src/**/*.mdx`, `../src/**/*.stories.{js,jsx,mjs,ts,tsx}`, and `../../../packages/ui/src/components/*.stories.{js,jsx,mjs,ts,tsx}`.
- Addons: `addon-docs`, `addon-a11y`, `addon-vitest`, `addon-themes`, `msw-storybook-addon`.
- Vite final: aliases `@` → dashboard `src/`, `@runsheet/ui` → `packages/ui/src/`; dedupes `react` / `react-dom`; injects `VITE_API_URL=https://api.example.invalid`.

[`apps/dashboard/.storybook/preview.tsx`](../../apps/dashboard/.storybook/preview.tsx):

- Decorators: `withThemeByClassName({ light: "", dark: "dark" }, parentSelector: "html")` then [`withAppProviders()`](../../apps/dashboard/src/storybook/decorators/withAppProviders.tsx).
- MSW: `initialize({ onUnhandledRequest: "bypass" })`; `mswLoader` loaded.
- Existing story sort: `UI > [Feedback, Forms, Data Display, Layout]`, then `Dashboard > [Data Display, Routing, Events, Items, Billing, Guestlists]`.

[`apps/dashboard/vitest.storybook.config.ts`](../../apps/dashboard/vitest.storybook.config.ts):

- Storybook Vitest plugin (`@storybook/addon-vitest/vitest-plugin`) wired to `.storybook/`; Playwright browser via `@vitest/browser-playwright`; setup file at `.storybook/vitest.setup.ts`.

Story file counts (verified at last update): **9** under `packages/ui/src/**`, **49** under `apps/dashboard/src/**`.

### 2.5 Boundary and coverage scripts (verified)

[`scripts/check-storybook-boundaries.mjs`](../../scripts/check-storybook-boundaries.mjs):

- Walks `apps/dashboard/src` and `packages/ui/src`.
- Resolves `@/` → `apps/dashboard/src/`, `@runsheet/ui/` → `packages/ui/src/`.
- Forbids production files from importing anything inside a `.storybook/` directory, any `*.stories.*` file, or any `*.mdx` file.
- Allowed importers: files under `.storybook/`, files under `apps/dashboard/src/storybook/` or `packages/ui/src/storybook/` (the latter does not exist today), and files matching `.stories.*`, `.test.*`, `.spec.*`.
- **Not enforced by this script:** the script does not prevent `packages/ui/src/**` from importing `@/` or dashboard paths. That direction is "enforced" today only by the fact that `packages/ui/package.json` has no `@runsheet/dashboard` dependency and the tsconfig has no `@/` alias — i.e., it would not type-check if attempted. Worth keeping in mind when reviewing migrations.

[`scripts/check-storybook-coverage.mjs`](../../scripts/check-storybook-coverage.mjs) + [`scripts/storybook-coverage.config.mjs`](../../scripts/storybook-coverage.config.mjs):

- **Strict** (fails build): `packages/ui/src/components/*.tsx` — direct children only. Each must have either a colocated `<Name>.stories.tsx` *or* be referenced by a sibling `.stories.tsx` import.
- **Advisory** (warns, does not fail): `apps/dashboard/src/components/**/*.tsx` and `apps/dashboard/src/modules/**/components/*.tsx`.
- Supported patterns: `*.tsx`, `**/*.tsx`, `**/components/*.tsx`. Adding a new pattern requires extending the matcher.
- Non-candidate files (skipped): `*.stories.tsx`, `*.test.tsx`, `*.spec.tsx`, anything under a `/storybook/` segment.

### 2.6 Existing wrapper pattern (the model to follow)

[`packages/ui/src/components/status-badge.tsx`](../../packages/ui/src/components/status-badge.tsx) is a tone-agnostic, copy-free primitive: it accepts `label: ReactNode`, `tone`, `variant`, `dot`, and applies the right Tailwind token classes per tone. The dashboard wraps it with the domain mapping + i18n at:

- [`apps/dashboard/src/modules/items/components/item-status-badge.tsx`](../../apps/dashboard/src/modules/items/components/item-status-badge.tsx)
- [`apps/dashboard/src/modules/guestlists/components/guestlist-status-badge.tsx`](../../apps/dashboard/src/modules/guestlists/components/guestlist-status-badge.tsx)
- [`apps/dashboard/src/modules/workspaces/billing/components/billing-status-badge.tsx`](../../apps/dashboard/src/modules/workspaces/billing/components/billing-status-badge.tsx)
- `ActiveStatusBadge` / `PendingInviteStatusBadge` inside [`apps/dashboard/src/components/drawer/drawer-primitives.tsx`](../../apps/dashboard/src/components/drawer/drawer-primitives.tsx)

This is the contract this plan codifies and extends.

---

## 3. Ownership Rules

### 3.1 `packages/ui` MAY contain

- Visual primitives (shadcn-named tokens, v2.5 utilities where shadcn vocabulary doesn't cover the concept).
- shadcn / Radix wrappers under `components/ui/`.
- Generic layout components (containers, sections, separators) **iff** they have no app/feature semantics.
- Generic state surfaces: loading, empty, error, with copy provided via props.
- Generic form / display helpers (alert, badge, status-circle, settings-panel).
- The reusable data-table shell ([`packages/ui/src/data-table/`](../../packages/ui/src/data-table/)) and its hooks/types.
- Generic, app-agnostic UI hooks (e.g. [`use-mobile.ts`](../../packages/ui/src/hooks/use-mobile.ts)).
- Token surface in `styles.css` / `animations.css`.

### 3.2 `packages/ui` MUST NOT contain

- GraphQL documents, generated GraphQL types (`graphql-env.d.ts`), or `gql.tada` calls.
- `urql` hooks (`useQuery`, `useMutation`, `useClient`).
- `@tanstack/react-router` types/values *unless* explicitly designed as a polymorphic primitive that takes a `Link` component via props.
- `workspaceSlug` / `eventSlug` / route-param semantics.
- Permission checks or any reference to `apps/dashboard/src/lib/permissions.ts`-style helpers.
- App / session / workspace / event provider implementations or imports.
- `@runsheet/i18n` and `useTranslation()` calls. Copy is a prop, not a dependency.
- `~/lib/...` or `@/...` imports (these reach into the dashboard).
- Product-specific workflows (event create flow, billing flow, invitation flow, etc.).

### 3.3 `apps/dashboard` SHOULD contain

- Route components under [`src/routes/`](../../apps/dashboard/src/routes/) (file routes own URL, search validation, loaders, redirects).
- Module pages, module components, module hooks under [`src/modules/<domain>/`](../../apps/dashboard/src/modules/).
- GraphQL hooks (one file per operation under `modules/<domain>/api/use-<thing>.ts`; documents live in [`src/graphql/`](../../apps/dashboard/src/graphql/)).
- Product-specific wrappers around `@runsheet/ui` primitives (the `ItemStatusBadge` pattern).
- Permission-aware UI (convenience layer; backend authorization remains authoritative).
- Workspace/event-aware shell components ([`src/components/shell/`](../../apps/dashboard/src/components/shell/), [`src/components/layout/`](../../apps/dashboard/src/components/layout/)).
- Storybook decorators, MSW handlers, mocks, factories in [`src/storybook/`](../../apps/dashboard/src/storybook/).

### 3.4 i18n ownership (explicit)

- `packages/ui` **does not** call `useTranslation()` and **does not** depend on `@runsheet/i18n`.
- Generic UI that carries copy must accept `title`, `description`, `label`, `actionLabel`, etc. as props.
- Dashboard wrappers own translated copy and product semantics; they call `useTranslation()` and pass the resulting strings into the UI primitive.
- If a component cannot be rendered without dashboard i18n strings inlined, it is not yet ready for `packages/ui`.

### 3.5 Boundary recommendations (current + proposed)

Codified rules (some enforced, some advisory):

- `packages/ui` must not import from `apps/dashboard` or use the `@/` alias.
- `packages/ui` must not import GraphQL docs, generated types, `urql`, `@tanstack/react-router`, dashboard contexts, or `@runsheet/i18n`.
- `apps/dashboard` may import from `@runsheet/ui` freely.
- Stories may import Storybook helpers only from storybook-safe paths (`apps/dashboard/src/storybook/**`, `apps/dashboard/.storybook/**`).
- Production code must not import `.storybook/` files, `*.stories.*`, or `*.mdx`. (Enforced by `check-storybook-boundaries`.)

What today's scripts enforce:

- `check-storybook-boundaries.mjs` enforces only the production-vs-storybook split. It does **not** enforce `packages/ui` ↛ `apps/dashboard`.

What is enforced indirectly:

- `packages/ui/package.json` has no `@runsheet/dashboard` dependency and the tsconfig has no `@/` path → such imports would fail `pnpm typecheck`.
- The exports map in `packages/ui/package.json` explicitly nulls `./components/*.stories` paths.

What is **not** enforced anywhere today:

- Importing `@runsheet/i18n` from `packages/ui` would compile fine (since the package isn't pinned away). This plan recommends a future tiny script-level guard or a Biome lint rule, but does not change tooling in this turn.

---

## 4. Promotion Checklist

A component moves from `apps/dashboard` to `packages/ui` only if **all** of the following hold:

- [ ] No GraphQL imports (`urql`, `gql.tada`, `@/graphql/*`, generated types).
- [ ] No router imports (`@tanstack/react-router`).
- [ ] No app context / provider imports (workspace context, event context, urql client, session/bootstrap).
- [ ] No workspace / event / billing / role / permission business logic.
- [ ] No `@runsheet/i18n` calls baked in. Copy is a prop (or the entire component is icon/glyph-only).
- [ ] No product copy hard-coded unless trivially generic (e.g. "Loading…" is generic; "Loading workspace…" is not).
- [ ] Clean props contract: explicit types, no `any`, all required props non-optional, optional props typed as `T | undefined` per existing repo style.
- [ ] At least one real consumer exists today; a second consumer is in sight or already wrapping the same shape inline.
- [ ] Storybook story exists (mandatory if the file lands in `packages/ui/src/components/*.tsx` — strict scope).
- [ ] Tests exist for any pure logic the component encodes (rare in ui; tests would live as `*.test.ts` siblings — note `packages/ui` has no unit-test runner today, so this means logic should be extracted to `apps/dashboard/src/lib/*` or kept inline).
- [ ] No circular package dependencies introduced.
- [ ] No visual regression vs. the existing dashboard usage (verify by reusing the dashboard story under the new import path).
- [ ] Exports are stable and intentional: the file uses the existing exports map (`./components/<name>`) and is not re-aggregated through a hidden barrel.

---

## 5. Component Classification Audit

The table covers every folder the brief named, plus the modules surfaced during the audit. Risk is rated on a 1–3 scale (1 = low). "Storybook requirement" reflects current scope (strict only for direct children of `packages/ui/src/components/`).

### 5.1 Dashboard shared components

| Component / folder | Current location | Classification | Recommended action | Reason | Risk | Storybook requirement |
| --- | --- | --- | --- | --- | --- | --- |
| `drawer-primitives.tsx` | [`apps/dashboard/src/components/drawer/drawer-primitives.tsx`](../../apps/dashboard/src/components/drawer/drawer-primitives.tsx) | Needs further review | **Keep in dashboard**; later isolate truly generic sub-components | File mixes generic surfaces (`DrawerSection`, `PropertyRows`, `formatAbsoluteDate`) with member-domain logic (`MemberDrawerHeader`, `DrawerRoleCard`, `DestructiveConfirmationDialogContent` that hard-codes avatar+email, `getWorkspaceRoleDescription`). It is also under active maintenance — most recent commit on this file is the current HEAD's `02bed44e Update drawer-primitives.tsx` per `git log`. Splitting now risks merge churn. | 3 | Story optional today; required if/when generic subset lands in ui |
| `form.tsx` | [`apps/dashboard/src/components/form/form.tsx`](../../apps/dashboard/src/components/form/form.tsx) | Keep in dashboard | **Keep** | Wires `AlertMessage` (from ui) with `useFormErrorHandlers` from [`apps/dashboard/src/lib/form-errors.ts`](../../apps/dashboard/src/lib/form-errors.ts), an app-only error shape. | 2 | Advisory only |
| `use-autosave-form.ts` | [`apps/dashboard/src/components/form/use-autosave-form.ts`](../../apps/dashboard/src/components/form/use-autosave-form.ts) | Needs further review | **Defer** | Pure hook with no i18n/router/app imports — only `react-hook-form`. But `packages/ui` does not depend on `react-hook-form` today, and the hook has a single consumer. Hold until a second consumer appears. | 2 | N/A (hooks are not in coverage scope) |
| `routing/button-link.tsx` | [`apps/dashboard/src/components/routing/button-link.tsx`](../../apps/dashboard/src/components/routing/button-link.tsx) | Keep in dashboard | **Keep** | Direct wrapper around TanStack `Link`. A future polymorphic `Button asChild` in ui could absorb the visual side, but it is not in scope here. | 1 | Story exists ([`ButtonLink.stories.tsx`](../../apps/dashboard/src/components/routing/ButtonLink.stories.tsx)) |
| `routing/route-pending-state.tsx` | [`apps/dashboard/src/components/routing/route-pending-state.tsx`](../../apps/dashboard/src/components/routing/route-pending-state.tsx) | Move to packages/ui | **Promote** to a generic `PendingState` primitive | Pure UI; only imports `Spinner` from ui. No i18n, no router, no app context. | 1 | Strict — must ship with a colocated story in ui |
| `routing/route-error-state.tsx` | [`apps/dashboard/src/components/routing/route-error-state.tsx`](../../apps/dashboard/src/components/routing/route-error-state.tsx) | Split | **Split**: visual primitive (`ErrorState`) to ui, dashboard wrapper stays | Uses `useTranslation()` for two strings and `Button` from ui. Visual shape is generic. | 1 | Strict for the new ui primitive |
| `routing/route-not-found-state.tsx` | [`apps/dashboard/src/components/routing/route-not-found-state.tsx`](../../apps/dashboard/src/components/routing/route-not-found-state.tsx) | Split | **Split**: reuse new `ErrorState` (or existing `EmptyStateCard` with an `eyebrow` extension), dashboard wrapper stays | Uses `useTranslation()` + `ButtonLink`. | 1 | Strict for the ui primitive (only if new) |
| `routing/unfinished-route-state.tsx` | [`apps/dashboard/src/components/routing/unfinished-route-state.tsx`](../../apps/dashboard/src/components/routing/unfinished-route-state.tsx) | Keep in dashboard | **Keep** | Imports `ButtonLink` + `DEFAULT_EVENT_LIST_SEARCH` from `@/modules/events/lib/event-list-search`. Domain-coupled. | 1 | Story exists |
| `layout/dashboard-layout.tsx` | [`apps/dashboard/src/components/layout/dashboard-layout.tsx`](../../apps/dashboard/src/components/layout/dashboard-layout.tsx) | Keep in dashboard | **Keep** | Wires `auth-route-guards`, workspace context, `EventSidebar`. | 2 | Advisory only |
| `shell/*` | [`apps/dashboard/src/components/shell/`](../../apps/dashboard/src/components/shell/) (`breadcrumbs`, `dashboard-sidebar`, `dashboard-topbar`, `sidebar-nav`, `user-menu`, `workspace-switcher`, `route-shell/`) | Keep in dashboard | **Keep** as a whole | Each file wires `useTranslation`, TanStack Router, workspace context, permissions, or a combination. No second consumer. | 3 | Advisory only; 3 stories already exist (SidebarNav, WorkspaceBreadcrumbs, WorkspaceSwitcher) |
| `data-display/workspace-avatar.tsx` | [`apps/dashboard/src/components/data-display/workspace-avatar.tsx`](../../apps/dashboard/src/components/data-display/workspace-avatar.tsx) | Keep in dashboard | **Keep** | Domain shape (takes a workspace). The composing primitives (`Avatar`, `seedToColors`, `getAvatarInitials`) are already in ui. A future generic `EntityAvatar` could exist in ui but only if a second consumer appears. | 1 | Advisory only |
| `data-display/*` test files | [`avatar.test.ts`](../../apps/dashboard/src/components/data-display/avatar.test.ts), [`payment-card-brand-icon.test.ts`](../../apps/dashboard/src/components/data-display/payment-card-brand-icon.test.ts) | Tests | Leave in place | Pure helper tests, allowed under dashboard's test policy. | 1 | N/A |

### 5.2 Module components (representative scan)

A full per-file table would be long; this captures the classification at the folder level and calls out the components that show up as repeated patterns. Source-of-truth file listings: `apps/dashboard/src/modules/<...>/components/`.

| Module folder | Component count | Stories | Classification | Recommended action | Notes |
| --- | --- | --- | --- | --- | --- |
| `modules/auth/components` | 13 | 6 | Keep in feature module | **Keep** | Auth flows are app-shaped (router redirects, i18n, OAuth). |
| `modules/events/components` | ~24 | 7 | Keep in feature module | **Keep** | Event nav, settings page, dates editor — all event-context bound. |
| `modules/events/create-event/components` | 17 | 0 | Keep in feature module | **Keep**; **add stories** in Phase 6 | High-value missing story coverage. |
| `modules/guestlists/components` | 8 | 6 | Keep in feature module | **Keep** | `GuestlistStatusBadge` is the canonical wrapper pattern. |
| `modules/items/components` | 11 | 5 | Keep in feature module | **Keep** | `ItemStatusBadge`, `ItemListRow` already follow correct wrapping. |
| `modules/workspaces/billing/components` | ~28 | 8 | Keep in feature module | **Keep** | Billing flows are workspace+plan coupled. |
| `modules/workspaces/activity/components` | 4 source + 4 stories | 4 | Keep in feature module | **Keep** | |
| `modules/workspaces/members/components` | 10 | 1 | Keep in feature module | **Keep**; **add stories** in Phase 6 | Members drawer/list states under-covered. |
| `modules/workspaces/roles/components` | 11 | 2 | Keep in feature module | **Keep**; **add stories** in Phase 6 | Role detail/permissions tabs under-covered. |
| `modules/workspaces/settings/components` | 8 | 0 | Keep in feature module | **Keep**; **add stories** in Phase 6 | Workspace settings dialogs / forms under-covered. |
| `modules/workspaces/invitations/components` | unknown count | 1 | Keep in feature module | **Keep** | Not in original audit; surfaced during verification. |
| `modules/account/*`, `modules/files/*`, `modules/invite/*` | — | — | Keep in feature module | **Keep** | Not in the original brief; flagged for awareness. |

### 5.3 Repeated patterns worth watching (not migrating yet)

These appear in 2+ modules. Each is a candidate for future promotion **only after** a clear shape emerges:

- **Empty states** with icon + title + description + action — already abstracted into [`EmptyStateCard`](../../packages/ui/src/components/empty-state-card.tsx). Each module's `<Domain>EmptyState` is a thin wrapper; that's correct.
- **Status badges** — `StatusBadge` primitive + per-domain wrappers (items, guestlists, billing, members). The pattern is right; no further work.
- **Draggable list rows** with `@dnd-kit/sortable` — appears in `item-list-row`, `guestlist-list-row`. Two consumers, similar grid. Candidate for a `DraggableListRow` shell in ui *after* a third consumer (roles list?) confirms the props shape. Phase 5 at earliest.
- **Destructive confirm dialogs** — five+ bespoke implementations: `event-slug-change-confirm-dialog`, `deactivate-workspace-dialog`, `leave-workspace-dialog`, `slug-change-confirm-dialog`, `transfer-ownership-settings-dialog`, plus the inline one in `drawer-primitives.tsx`. The visual shape converges. Candidate for a Phase 3 `ConfirmDialog` primitive **only if** it can stay copy-free.
- **Toolbar shells** (search + action button + filters) — `events-toolbar`, `members-list-toolbar`, `activity-filter-bar`, `roles-settings-filters`. Variation is large. **Defer.**
- **Settings panel patterns** — already correctly abstracted via [`SettingsPanel`](../../packages/ui/src/components/settings-panel.tsx). No further work.

---

## 6. Migration Backlog

Single backlog table to drive the phased plan. Priorities: P0 = next batch; P1 = after batch 1 verified; P2+ = later phases.

| Priority | Candidate | Target package / location | Action | Dependencies | Acceptance criteria | Storybook requirement | Risk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P0 | `RoutePendingState` → `PendingState` | `packages/ui/src/components/pending-state.tsx` | **Move + rename** | None (only `Spinner` import) | New ui component with `fullScreen?: boolean`; dashboard imports new path; old file deleted; existing story migrated to ui | Strict — colocated `pending-state.stories.tsx` required | 1 |
| P0 | `RouteErrorState` visual half → `ErrorState` | `packages/ui/src/components/error-state.tsx` | **Split** | New ui component first; dashboard wrapper updated | Generic primitive accepts `title`, `description`, `icon?`, `actions?`, `fullScreen?`, `tone?`; dashboard wrapper retains `useTranslation()` + retry button | Strict — colocated story required | 1 |
| P0 | `RouteNotFoundState` visual half | Either extend `EmptyStateCard` with `eyebrow` **or** reuse new `ErrorState` | **Split** | Depends on P0 `ErrorState` | Either path: dashboard wrapper keeps i18n + `ButtonLink`; no new product copy in ui | Existing story stays in dashboard; ui story already exists for `EmptyStateCard` | 1 |
| P1 | `ConfirmDialog` generic | `packages/ui/src/components/feedback/confirm-dialog.tsx` | **New primitive**, then migrate dashboard call sites in follow-up batches | Phase 3; needs prop shape proof from 3+ dialogs; **lands after Phase 2 subfolder restructure** | Copy-free; takes `title`, `description`, `confirmLabel`, `cancelLabel?`, `tone`, `onConfirm`; no avatar/email row baked in (that stays in dashboard wrapper) | Strict | 2 |
| P2 | Drawer generic primitives subset | `packages/ui/src/components/layout/drawer-section.tsx` (etc.) | **Extract subset** from `drawer-primitives.tsx` (`DrawerSection`, `PropertyRows`, maybe `DangerZone`) | Wait until `drawer-primitives.tsx` stabilizes; member-domain pieces must stay in dashboard | Each promoted piece has no `useTranslation` and no member-shape props | Strict | 3 |
| P2 | `DraggableListRow` shell | `packages/ui/src/components/data-display/draggable-list-row.tsx` | **New primitive** | A third consumer must exist (items + guestlists + one more) | Generic grid-area shell; drag/grip wiring; consumers supply slots | Strict | 2 |
| P3 | `EmptyStateCard.eyebrow` | `packages/ui/src/components/feedback/empty-state-card.tsx` | **Extend** | Only if NotFound prefers reusing card | Add optional `eyebrow` slot above title without breaking existing API | Existing story extended with new args | 1 |
| Defer | `use-autosave-form` | TBD | **Hold** | Second consumer required; ui package would have to depend on `react-hook-form` | If promoted: ui adds `react-hook-form` peer dep | N/A | 2 |
| Defer | App shell (sidebar, topbar, switcher, breadcrumbs) | TBD | **Hold** | No second consumer app; workspace/event coupling pervasive | If ever promoted: a generic `<Shell slots>` with no router/i18n dependencies | TBD | 3 |
| Story-only P1 | `create-event` flow stories | `apps/dashboard/src/modules/events/create-event/components/*.stories.tsx` | **Add stories** | None | At least 3 stories covering: basics, dates, guestlists+items selection | Advisory | 1 |
| Story-only P1 | Workspace settings stories | `apps/dashboard/src/modules/workspaces/settings/components/*.stories.tsx` | **Add stories** | None | Story for main form + each dialog (deactivate, slug change, transfer ownership) | Advisory | 1 |
| Story-only P1 | Members drawer / list stories | `apps/dashboard/src/modules/workspaces/members/components/*.stories.tsx` | **Add stories** | None | Stories for `MemberDetailDrawer`, `LeaveWorkspaceDialog`, mobile/list states | Advisory | 1 |
| Story-only P2 | Roles detail / permissions stories | `apps/dashboard/src/modules/workspaces/roles/components/*.stories.tsx` | **Add stories** | None | Stories for `RoleDetailDrawer` tabs (overview, assigned users, permissions), `RoleCreateDrawer` | Advisory | 1 |

---

## 7. Do Not Migrate Yet

Concrete list of components/folders that **must stay in `apps/dashboard`** for the foreseeable future, with reasons.

| Area | Path | Reason to keep |
| --- | --- | --- |
| App shell | [`apps/dashboard/src/components/shell/`](../../apps/dashboard/src/components/shell/) (`dashboard-sidebar`, `dashboard-topbar`, `breadcrumbs`, `sidebar-nav`, `user-menu`, `workspace-switcher`, `route-shell/`) | Pervasive coupling: TanStack Router, `useTranslation`, workspace context, permissions, dashboard `lib/routes` and `lib/storage`. No second consumer. |
| Dashboard layout | [`apps/dashboard/src/components/layout/dashboard-layout.tsx`](../../apps/dashboard/src/components/layout/dashboard-layout.tsx) | Auth bootstrap + workspace context wiring. |
| Router `ButtonLink` | [`apps/dashboard/src/components/routing/button-link.tsx`](../../apps/dashboard/src/components/routing/button-link.tsx) | Direct dependency on `@tanstack/react-router`. |
| `UnfinishedRouteState` | [`apps/dashboard/src/components/routing/unfinished-route-state.tsx`](../../apps/dashboard/src/components/routing/unfinished-route-state.tsx) | Imports `ButtonLink` + `DEFAULT_EVENT_LIST_SEARCH` from `@/modules/events/lib/event-list-search`. |
| `Form` wrapper | [`apps/dashboard/src/components/form/form.tsx`](../../apps/dashboard/src/components/form/form.tsx) | Bound to `useFormErrorHandlers` from `@/lib/form-errors.ts`. |
| `drawer-primitives.tsx` (whole file) | [`apps/dashboard/src/components/drawer/drawer-primitives.tsx`](../../apps/dashboard/src/components/drawer/drawer-primitives.tsx) | Member-domain shaped (avatar+email rows, role descriptions, `MemberDrawerHeader`). Under active edits — most recent commit on this file is the current HEAD's `02bed44e Update drawer-primitives.tsx`. Even the apparently generic pieces should wait until the active work settles. |
| Feature pages | All `<module>-page.tsx` and `<page>-settings-page.tsx` files in `modules/**` | Compose workspace/event context + GraphQL hooks + permissions + URL search state. Pages are containers, not primitives. |
| Domain wrappers around primitives | `ItemStatusBadge`, `GuestlistStatusBadge`, `BillingStatusBadge`, `ActiveStatusBadge`, `PendingInviteStatusBadge`, `WorkspaceAvatar`, `<Domain>EmptyState` (items, guestlists, events, activity) | These exist *because* they hold the i18n + tone mapping. They are exactly where they should be. |
| Create-event flow | [`apps/dashboard/src/modules/events/create-event/components/`](../../apps/dashboard/src/modules/events/create-event/components/) | Multi-step product flow; section pills, applies-to controls, chip buttons all encode product semantics. |
| Billing components | [`apps/dashboard/src/modules/workspaces/billing/components/`](../../apps/dashboard/src/modules/workspaces/billing/components/) | Plan + usage + Stripe portal + workspace plan limits — workspace-app-specific. |
| Members / roles components | [`apps/dashboard/src/modules/workspaces/members/components/`](../../apps/dashboard/src/modules/workspaces/members/components/), [`.../roles/components/`](../../apps/dashboard/src/modules/workspaces/roles/components/) | Permission + invitation + role logic. |
| Workspace settings dialogs | [`apps/dashboard/src/modules/workspaces/settings/components/`](../../apps/dashboard/src/modules/workspaces/settings/components/) | Workspace-shape props (slug, owner email, member list). |
| App-level utilities | [`apps/dashboard/src/lib/permissions.ts`](../../apps/dashboard/src/lib/permissions.ts), [`apps/dashboard/src/lib/form-errors.ts`](../../apps/dashboard/src/lib/form-errors.ts), [`apps/dashboard/src/lib/auth-route-guards.ts`](../../apps/dashboard/src/lib/auth-route-guards.ts), [`apps/dashboard/src/lib/urql-client.ts`](../../apps/dashboard/src/lib/urql-client.ts), [`apps/dashboard/src/lib/routes.ts`](../../apps/dashboard/src/lib/routes.ts), [`apps/dashboard/src/lib/csrf.ts`](../../apps/dashboard/src/lib/csrf.ts), [`apps/dashboard/src/lib/env.ts`](../../apps/dashboard/src/lib/env.ts) | App-shaped or product-shaped. |

---

## 8. Recommended Target Structure

### 8.1 `packages/ui` (target)

Phase 2 introduces subfolder categorization aligned with the existing Storybook story titles. After Phase 2 the layout is:

```text
packages/ui/src/
  components/
    feedback/                # alert-message, empty-state-card, error-state, pending-state
                             # NEW in this category (later phases): confirm-dialog (Phase 3)
    forms/                   # colorpicker, datepicker
    data-display/            # image-placeholder, payment-card-brand-icon, status-badge, status-circle
                             # NEW in this category (later phases): draggable-list-row (Phase 5, conditional)
    layout/                  # settings-panel
                             # NEW in this category (later phases): drawer-section (Phase 5, conditional, extracted subset)
    ui/                      # shadcn primitives (unchanged; no story requirement)
  data-table/                # unchanged
  hooks/                     # generic UI hooks
  lib/                       # cn, seed, future generic helpers only
  styles.css                 # token surface (unchanged)
```

Subfolder taxonomy is fixed at four categories — Feedback, Forms, Data Display, Layout — matching the canonical Storybook sort order in [`apps/dashboard/.storybook/preview.tsx`](../../apps/dashboard/.storybook/preview.tsx) and the four story-title prefixes already in use across all current ui stories. Do not introduce a fifth category casually; if a future component does not fit one of the four, raise it as a structural decision before adding it.

Rules to keep in mind:

- Inside `packages/ui/src/**`, import other UI package files **relatively** (per [`packages/ui/CLAUDE.md`](../../packages/ui/CLAUDE.md)). After Phase 2, that means relative to the file's subfolder (e.g. an empty-state-card story imports `./empty-state-card`; a cross-category import would be `../forms/datepicker`, which should be rare).
- Do not introduce a barrel `index.ts` (per-subfolder or otherwise). The exports map in `package.json` is the public surface.
- Do not introduce a `packages/ui/src/storybook/` directory unless a UI-only Storybook is added (§9).
- `components/ui/` (shadcn primitives) is intentionally not categorized — those are a separate, vendor-shaped tier and stay flat under `ui/`.

### 8.2 `apps/dashboard` (target)

No structural change. The current layout is correct:

```text
apps/dashboard/src/
  app/         # providers, bootstrap
  routes/      # TanStack file routes
  modules/     # domain implementation (each domain has api/, components/, lib/, context/ as needed)
  components/  # shared dashboard layout/routing/display (kept; not migrated wholesale)
  graphql/     # gql.tada documents
  lib/         # cross-cutting browser helpers
  storybook/   # Storybook-only support (decorators, mocks, utils, types)
```

What changes during migration:

- A few files under `apps/dashboard/src/components/routing/` shrink (the visual half moves; the i18n+router wrapper stays).
- The dashboard becomes a slightly thinner consumer of ui primitives. No new app folders are introduced.

### 8.3 Page → view split (emerging dashboard pattern)

The dashboard is moving toward splitting each route's main component into a thin **page** (container; owns URL/search state, GraphQL hooks, workspace/event context, permissions, callbacks, toasts) and a **view** (rendered shape; takes already-resolved props, uses `useTranslation` for copy but no app context). Examples already landed:

- [`guestlists-page.tsx`](../../apps/dashboard/src/modules/guestlists/components/guestlists-page.tsx) + [`guestlists-view.tsx`](../../apps/dashboard/src/modules/guestlists/components/guestlists-view.tsx) + [`GuestlistsView.stories.tsx`](../../apps/dashboard/src/modules/guestlists/components/GuestlistsView.stories.tsx)
- [`item-list-page.tsx`](../../apps/dashboard/src/modules/items/components/item-list-page.tsx) + [`items-view.tsx`](../../apps/dashboard/src/modules/items/components/items-view.tsx) + [`ItemsView.stories.tsx`](../../apps/dashboard/src/modules/items/components/ItemsView.stories.tsx)
- [`event-memberships-page.tsx`](../../apps/dashboard/src/modules/events/components/event-memberships-page.tsx) + [`event-members-view.tsx`](../../apps/dashboard/src/modules/events/components/event-members-view.tsx) + [`EventMembersView.stories.tsx`](../../apps/dashboard/src/modules/events/components/EventMembersView.stories.tsx)

This is the right pattern for high-value Phase 6 story coverage: stories render the meaningful product shape without dragging route loaders, URL parsing, or MSW handlers into the canvas. Recommended: continue applying this split to the other complex pages listed in §9.3 (create-event, workspace settings, members detail drawer, roles detail). Both files stay in dashboard — neither belongs in `packages/ui` — but the view is the unit that gets the story.

### 8.4 Future workspace layout (roadmap awareness)

The product roadmap expects additional frontend apps. Today only `apps/dashboard` exists; the others are planned, not present. The eventual shape (illustrative):

```text
apps/
  dashboard/                # current operator app (only one today)
  admin/                    # planned: internal/admin panel
  external/                 # planned: external + attendee briefings (Vite app); working name — see §17
  marketing/                # planned: marketing website; not expected to share dashboard/product UI heavily
  storybook/                # planned (later): Storybook host/composition layer; runtime+config only, no app-specific mocks

packages/
  ui/                       # design-system + reusable UI primitives (current)
  i18n/                     # current
  validation/               # current
```

Ownership rules under this future shape:

- `packages/ui` remains the only shared reusable UI package. Same constraints as today (no GraphQL, no router, no app context, no i18n).
- `dashboard`, `admin`, and `external` each own their product-specific composition, routes, GraphQL, permissions, and storybook support (`apps/<name>/src/storybook/`).
- `marketing` is expected to stay mostly separate. If it shares anything, it is likely low-level brand tokens or static assets — not product UI components.
- **Do not create `packages/product-ui` yet.** Only consider it later, and only if `dashboard` / `admin` / `external` repeatedly share product-level components that are too app-shaped for `packages/ui` and too duplicated to keep copy-pasted. Two real cases minimum before opening the conversation.
- `apps/storybook` is a future *host* — it owns the runtime, the composition root, and shared theme decorators. It does not own app-specific decorators, mocks, factories, or component code. App-specific Storybook support stays in `apps/<name>/src/storybook/`.

This is forward-looking only — none of these folders exist today and no scaffolding is in scope for this plan.

---

## 9. Storybook Strategy

### 9.1 Single-Storybook decision (current)

**Keep one Storybook in `apps/dashboard/.storybook/`** while `apps/dashboard` is the only frontend app with meaningful stories. Per the roadmap (§8.4), `apps/admin` and `apps/external` are planned but do not yet exist. `apps/marketing` is planned but is not expected to share dashboard/product UI heavily, so it does not drive this decision.

Why keep it as-is for now:

- The Storybook glob already covers `packages/ui/src/components/*.stories.tsx`.
- The Vite aliases (`@`, `@runsheet/ui`) and MSW / theme decorators are wired and working.
- The Storybook Vitest runner ([`vitest.storybook.config.ts`](../../apps/dashboard/vitest.storybook.config.ts)) is configured against this single config.
- A second `packages/ui/.storybook/` would duplicate Tailwind setup, the theme decorator, and (if extended) MSW wiring, without delivering any additional value while only one app exists.

When to reconsider:

- A second app — specifically `apps/admin` or `apps/external` — reaches the point of having meaningful stories. At that point the Storybook runtime should move out of `apps/dashboard/.storybook/` (see §9.1.1).
- App decorators start polluting UI stories (e.g. UI stories rely on a workspace context just to render). If you find yourself reaching for `withAppProviders` in a `packages/ui/src/components/*.stories.tsx` file, the architecture is leaking — fix that before splitting Storybook.
- The marketing app appearing is **not** by itself a reason to move; per §8.4 it is not expected to consume dashboard/product UI.

### 9.1.1 Future direction: `apps/storybook` (not now)

Once `apps/admin` or `apps/external` has meaningful Storybook coverage, the Storybook runtime should move to a dedicated `apps/storybook` workspace. The split is:

- **`apps/storybook` owns:** the Storybook runtime (`storybook` deps, `.storybook/main.ts`, `.storybook/preview.tsx`, the shared theme decorator, Vite/Tailwind glue, the composition root), plus the story glob that pulls stories from each app and from `packages/ui`.
- **Each app owns:** its own colocated stories and its own `apps/<name>/src/storybook/` support code (decorators that wire app-specific providers, MSW handlers, factories, mock router, mock session). For example: `apps/dashboard/src/storybook/`, `apps/admin/src/storybook/` (when it exists), `apps/external/src/storybook/` (when it exists).
- **`packages/ui` owns:** its components and colocated `*.stories.tsx`. No `packages/ui/.storybook/` is introduced.

Non-negotiables for that future move:

- Stories stay **colocated with the components they document** — no `apps/storybook/stories/...` mirror folders.
- `apps/storybook` does **not** own app-specific decorators, mocks, factories, or component code. It is a host, not a consumer.
- The Storybook Vitest runner ([`vitest.storybook.config.ts`](../../apps/dashboard/vitest.storybook.config.ts)) moves alongside the runtime when the host moves.

**Do not move Storybook now.** Triggering the move requires a second app with meaningful coverage; the existence of `packages/ui` alone is not a trigger. None of this affects Phase 1 of this plan.

### 9.2 Story levels

Three explicit tiers; each has a different decorator/mocks budget.

| Level | Location | Decorators | Networking | Examples |
| --- | --- | --- | --- | --- |
| UI primitive | `packages/ui/src/components/*.stories.tsx` | Theme only | None | `StatusBadge`, `EmptyStateCard`, `AlertMessage`, the new `PendingState` / `ErrorState` |
| Dashboard product | `apps/dashboard/src/modules/<domain>/components/*.stories.tsx` (and `apps/dashboard/src/components/**/*.stories.tsx`) | Theme + `withAppProviders` | MSW handlers, mocked router context, factories from [`apps/dashboard/src/storybook/mocks/factories.ts`](../../apps/dashboard/src/storybook/mocks/factories.ts) | `EventsToolbar`, `MembersListTable`, `PlanCard` |
| Flow / page | Same as product, but tagged for the page-level state under test | Full provider stack | Full MSW handler set | `GuestlistsView`, `GuestlistsPage`, `EventsView` |

Rules:

- UI primitive stories must not import `@/...` or `apps/dashboard/...`. (The boundary script does not enforce direction today — reviewers must catch it; a future addition to the script could.)
- UI primitive stories must not import from `apps/dashboard/src/storybook/`.
- Product/flow stories may import factories/decorators from `apps/dashboard/src/storybook/`.
- Story file naming: keep what each location already uses. `packages/ui` uses kebab-case (`status-badge.stories.tsx`); `apps/dashboard` mostly uses PascalCase (`StatusBadge.stories.tsx`). Don't churn naming in this migration; if a fresh convention is desired, do it in a separate cleanup PR.
- Each story should cover the meaningful visual states for that surface: default, disabled, loading, error, empty, mobile/constrained-width where relevant — only when those states actually differ.

### 9.3 High-value missing dashboard stories (Phase 6)

Confirmed gaps from the verification pass:

- `modules/events/create-event/components/*.stories.tsx` — **0 stories**; multi-step flow. Add stories for: basics section, dates section, guestlist/item selection, footer states.
- `modules/workspaces/settings/components/*.stories.tsx` — **0 stories**. Add for: main form, slug change dialog, deactivate dialog, transfer ownership dialog, time/region section.
- `modules/workspaces/members/components/*.stories.tsx` — **1 story** (`MembersListTable`). Add for: member detail drawer (with role tabs), leave workspace dialog, members list toolbar.
- `modules/workspaces/roles/components/*.stories.tsx` — **2 stories** (`RoleBadges`, `RolesSettingsTable`). Add for: role detail drawer (each tab), role create drawer, permission draft editor.
- `modules/workspaces/billing/components/*.stories.tsx` — **8 stories** already. Optionally add: change plan modal content, success states, past-due / over-limit banner edge cases.

---

## 10. Testing & Quality Gates

### 10.1 Commands (verified to exist)

| Command | Source | What it checks |
| --- | --- | --- |
| `pnpm typecheck` | root `package.json` → `turbo run typecheck` | Per-package TS; dashboard also runs `gql.tada check` |
| `pnpm lint` | root → `turbo run lint` | Per-package Biome lint; per-package boundary script runs first |
| `pnpm test` | root → `pnpm test:unit` → `turbo run test` | Vitest unit tests; dashboard `check:test-policy` runs first |
| `pnpm check:storybook-boundaries` | root | Production code does not import storybook-only modules |
| `pnpm check:storybook-coverage` | root | Strict scope: ui component files have colocated stories. Today: `packages/ui/src/components/*.tsx` (flat). After Phase 2: each `packages/ui/src/components/<category>/*.tsx` subfolder (`feedback`, `forms`, `data-display`, `layout`). |
| `pnpm --filter @runsheet/dashboard storybook:test` | dashboard | Storybook Vitest runner (browser, Playwright) — runs stories as tests |
| `pnpm verify` | root | Full pre-merge gate (`codegen:check && db:check && typecheck && lint && test:all && build`) |

A migration batch is considered ready when, at minimum, `pnpm typecheck`, `pnpm lint`, `pnpm check:storybook-boundaries`, and `pnpm check:storybook-coverage` are green; ideally also `pnpm test` and `pnpm --filter @runsheet/dashboard storybook:test`.

### 10.2 What "tests" means for migrated UI components

Per [`apps/dashboard/CLAUDE.md`](../../apps/dashboard/CLAUDE.md) and the [`check-test-policy.mjs`](../../apps/dashboard/scripts/check-test-policy.mjs) script, dashboard tests are **Vitest unit tests for pure helpers only** (`*.test.ts`). No React Testing Library, no jsdom, no `*.test.tsx`, no `render(`.

`packages/ui` has no test runner configured (`test` script is a no-op). Stories are the contract for UI components.

Consequences for this migration:

- A migrated UI component's "test" is its Storybook story plus the Storybook Vitest runner (`storybook:test`) when run.
- Any pure logic the component encodes (sort, parse, dirty-state) lives in a `.ts` file and is unit-tested separately. Visual code does not get a unit test.

### 10.3 Boundary recommendations summary

Already enforced:

- Production code does not import `*.stories.*`, `.storybook/*`, or `*.mdx` (boundary script).
- `packages/ui` cannot import `@/...` (path alias does not exist in its tsconfig).
- `packages/ui` consumers cannot deep-import story files (exports map).

Not enforced (advisory; reviewer-checked):

- `packages/ui` not importing `@runsheet/i18n`, `@tanstack/react-router`, `urql`, `gql.tada`, or `@runsheet/dashboard`.
- UI primitive stories not importing `apps/dashboard/src/storybook/...`.

A future small extension to `check-storybook-boundaries.mjs` could mark these as forbidden when imported from `packages/ui/src/**`. **Not in scope here.**

---

## 11. Migration Phases

### Completion status

| Phase | Status | Landed in |
| --- | --- | --- |
| Phase 0 — Guardrails & docs | ✅ Complete | Plan committed (`80c6f8a3` / `08bdab93` / `7dd0edbd` Update frontend-ui-migration-plan.md) |
| Phase 1 — Low-risk visual primitives | ✅ Complete | `d328b58f Move route pending/error states into UI package` |
| Phase 2 — UI package structuring | ✅ Complete | `aa762e52 Organize UI components and update imports` |
| Phase 2 follow-up — Storybook router context for `GuestlistsView > LimitReached` | ✅ Complete | `9c3520d6 Update GuestlistsView.stories.tsx` (pre-existing story issue surfaced by storybook:test on the new ui glob; isolated story-only fix) |
| Phase 3 — `ConfirmDialog` primitive | ✅ Complete (primitive only; consumer migration deferred to Phase 5) | `ddd89b09 feat(ui): add confirm dialog primitive` |
| Phase 4 — Data-table contract docs | ✅ Complete | `dc6f15cd docs(ui): document data table contract` |
| Phase 5 — Feature splits (`ConfirmDialog` consumer migration) | 🔶 Partial — 3 proven dialogs migrated; leave-workspace deferred; DraggableListRow still pending | `1cfffb07 refactor(dashboard): use confirm dialog primitive` |
| Phase 6 — Storybook hardening | ✅ Complete — Batches 6.1–6.5 landed; see [storybook-hardening-plan.md](storybook-hardening-plan.md) | `fdfab45f` → `84f8ab11` (5 batches + 2 doc backfills) |
| Phase 7 — Cleanup | ✅ Complete — verification pass run; no production code or `packages/ui` changes required; one stale doc path fixed | Final cleanup pass |

### Phase 0 — Guardrails and documentation

**Goal:** land this document; verify the existing boundary and coverage scripts pass on `main`.

Acceptance criteria:

- [ ] `docs/dev/frontend-ui-migration-plan.md` exists and references only verified paths.
- [ ] `pnpm check:storybook-boundaries` exits 0.
- [ ] `pnpm check:storybook-coverage` reports zero strict failures.
- [ ] No code moves.

### Phase 1 — Low-risk visual primitives

**Status:** ✅ Completed in `d328b58f Move route pending/error states into UI package`. The Phase 2 commit later moved the new files into the `feedback/` subfolder, so their current paths reflect the post-Phase-2 layout.

**Goal:** promote `RoutePendingState` → `PendingState`; split `RouteErrorState` / `RouteNotFoundState` into ui primitive + dashboard wrapper.

Acceptance criteria:

- [x] `packages/ui/src/components/feedback/pending-state.tsx` exists with `pending-state.stories.tsx` covering default and full-screen states. Dashboard imports the new path.
- [x] `packages/ui/src/components/feedback/error-state.tsx` exists with colocated story covering: default, with action, full-screen, with eyebrow (404).
- [x] Dashboard wrappers `RouteErrorState` and `RouteNotFoundState` retain `useTranslation()` and (where relevant) `ButtonLink`; they consume the new ui primitive.
- [x] No imports from `apps/dashboard` inside `packages/ui`.
- [x] `pnpm check:storybook-boundaries` and `pnpm check:storybook-coverage` exit 0.
- [x] `pnpm typecheck` and `pnpm lint` exit 0.
- [x] `apps/dashboard/src/components/routing/RoutePendingState.stories.tsx` removed (the new ui story supersedes it); coverage scope reports no strict regressions.

### Phase 2 — UI package structuring

**Goal:** introduce subfolder categorization in `packages/ui/src/components/` so the package scales without becoming a flat dumping ground. Atomic structural refactor — no behavior change. All current top-level components move into the four canonical subfolders that already exist as story-title categories (`Feedback`, `Forms`, `Data Display`, `Layout`).

Target layout (each component named after the existing file):

```text
packages/ui/src/components/
  feedback/         alert-message, empty-state-card, error-state, pending-state
  forms/            colorpicker, datepicker
  data-display/     image-placeholder, payment-card-brand-icon, status-badge, status-circle
  layout/           settings-panel
  ui/               shadcn primitives (unchanged)
```

Mapping is fixed by the existing Storybook titles (verified via grep): every `.stories.tsx` already declares one of these four categories, so no story-title rewrites are needed and no taxonomy decision is up for grabs in this phase.

**Status:** ✅ Completed in `aa762e52 Organize UI components and update imports`. One small follow-up landed in `9c3520d6 Update GuestlistsView.stories.tsx` — it added router context (`parameters.app`) to the `GuestlistsView > LimitReached` story whose missing router decorator was surfaced by `storybook:test` after the glob change. Story-only fix; no production code touched; not a Phase 2 regression.

Acceptance criteria:

- [x] All 11 components (and their colocated `.stories.tsx`) currently at `packages/ui/src/components/*.tsx` moved into the matching subfolder per the table above. Used `git mv` to preserve history.
- [x] [`packages/ui/package.json`](../../packages/ui/package.json) `exports` map updated with per-subfolder entries: `"./components/feedback/*": "./src/components/feedback/*.tsx"`, `"./components/forms/*"`, `"./components/data-display/*"`, `"./components/layout/*"`. The single-level entry `"./components/*"` was removed once all importers were updated.
- [x] [`scripts/storybook-coverage.config.mjs`](../../scripts/storybook-coverage.config.mjs) `strict` array updated to list each subfolder as its own scope. No change to the matcher in [`scripts/check-storybook-coverage.mjs`](../../scripts/check-storybook-coverage.mjs).
- [x] [`packages/ui/CLAUDE.md`](../../packages/ui/CLAUDE.md) updated to describe the four-subfolder layout and how new components are classified.
- [x] All dashboard importers and stories that referenced `@runsheet/ui/components/<name>` updated to `@runsheet/ui/components/<category>/<name>`. Verified via repo-wide grep: zero remaining bare flat-name imports.
- [x] `pnpm check:storybook-boundaries`, `pnpm check:storybook-coverage`, `pnpm typecheck`, `pnpm lint` all green. Strict coverage report shows 11/11 across the four subfolders combined.
- [x] No new components added in this phase. No prop or behavior changes.

Out of scope for Phase 2:

- New components (`ConfirmDialog` is Phase 3).
- `packages/ui/src/components/ui/` (shadcn primitives) stays flat under `ui/` — different category, intentionally distinct from the v2.5 components above.
- `data-table/`, `hooks/`, `lib/`, `styles.css` — unchanged.
- Story title strings — they already use the right category names; no rename needed.
- The dashboard's own folder structure under `apps/dashboard/src/components/` — unchanged.

Recommended implementation order:

1. Add new subfolder entries to `packages/ui/package.json` exports map (additive; the old `"./components/*"` entry still resolves until step 5).
2. `git mv` each component and its `.stories.tsx` into the right subfolder.
3. Update `scripts/storybook-coverage.config.mjs` `strict` array.
4. Update `packages/ui/CLAUDE.md`.
5. Bulk-rewrite all dashboard importers and any internal ui-to-ui imports (note: per `packages/ui/CLAUDE.md`, intra-ui imports stay relative — `./feedback/error-state` from a sibling file, etc.).
6. Remove the stale `"./components/*"` exports entry.
7. Run all four verification commands.

### Phase 3 — Shared generic patterns

**Status:** ✅ Primitive landed. Three call sites proved the shape: [`event-slug-change-confirm-dialog`](../../apps/dashboard/src/modules/events/components/event-slug-change-confirm-dialog.tsx), [`slug-change-confirm-dialog`](../../apps/dashboard/src/modules/workspaces/settings/components/slug-change-confirm-dialog.tsx), [`deactivate-workspace-dialog`](../../apps/dashboard/src/modules/workspaces/settings/components/deactivate-workspace-dialog.tsx). [`leave-workspace-dialog`](../../apps/dashboard/src/modules/workspaces/members/components/leave-workspace-dialog.tsx) is a future Phase 5 candidate but currently embeds the member-domain avatar/email entity card (`DestructiveConfirmationDialogContent` from drawer-primitives); migrating it requires either an entity-card sibling or keeping the card in the dashboard wrapper. [`transfer-ownership-settings-dialog`](../../apps/dashboard/src/modules/workspaces/settings/components/transfer-ownership-settings-dialog.tsx) is a form dialog (select dropdowns + warnings), not a confirm — out of scope.

**Goal:** introduce `ConfirmDialog` primitive in ui if a generic prop shape can be proven against 3+ call sites. Do not migrate consumers in this phase.

Final primitive shape ([`packages/ui/src/components/feedback/confirm-dialog.tsx`](../../packages/ui/src/components/feedback/confirm-dialog.tsx)):

- `open`, `onOpenChange` — controlled open state.
- `title`, `description?` — header copy as `ReactNode` props.
- `children?` — optional body slot for product-specific content between description and footer (used by URL-preview rows, typed-name input, etc.).
- `confirmLabel`, `cancelLabel?` — button labels; omit `cancelLabel` to hide the cancel button entirely.
- `tone?: "default" | "destructive"` — switches the confirm button variant.
- `onConfirm` — callback.
- `confirmDisabled?`, `confirming?`, `confirmingLabel?` — disable + spinner + label-swap support for in-flight mutations.

No i18n, no router, no dashboard imports, no avatar/email row baked in.

Acceptance criteria:

- [x] `packages/ui/src/components/feedback/confirm-dialog.tsx` is copy-free, has `tone` (`default | destructive`), and accepts `title`, `description`, `confirmLabel`, `cancelLabel?`, `onConfirm`.
- [x] Colocated story exists with both tones and a busy/disabled state: `Default`, `Destructive`, `Disabled`, `Confirming`, `DestructiveConfirming`, `WithCustomContent`, `NoCancelButton`.
- [x] Dashboard call sites are *not* migrated in this phase — that's Phase 5. Phase 3 only proves the primitive.
- [x] Verification: `pnpm check:storybook-boundaries`, `pnpm check:storybook-coverage` (5/5 in `feedback/`), `pnpm typecheck`, `pnpm lint`, and `pnpm --filter @runsheet/dashboard storybook:test` (60 files / 276 tests) all green.

### Phase 4 — Data-display and table standardization

**Status:** ✅ Completed. Documentation landed at [`packages/ui/src/data-table/README.md`](../../packages/ui/src/data-table/README.md). Verified zero forbidden imports inside `packages/ui/src/data-table/` (no `@/`, no dashboard, no i18n, no router, no urql, no gql.tada) and that all 7 dashboard consumers (events index, events-table-columns, events-toolbar, members list page/table/toolbar, role-detail-assigned-users-tab) import only from the public `@runsheet/ui/data-table` path.

**Goal:** document the public contract of `@runsheet/ui/data-table` and confirm no per-module table glue has leaked into the package.

Acceptance criteria:

- [x] Inventory of `packages/ui/src/data-table/` public exports captured in [`packages/ui/src/data-table/README.md`](../../packages/ui/src/data-table/README.md) (not a new abstraction).
- [x] No new code landed; no consumer migrations beyond verifying that imports already use the public path.

### Phase 5 — Feature splits where pattern is proven

**Status:** 🔶 Partial — the three proven `ConfirmDialog` consumers have been migrated. Remaining Phase 5 work (leave-workspace consumer + `DraggableListRow` primitive) is still pending.

**Goal:** migrate consumers to `ConfirmDialog` (Phase 3). Consider `DraggableListRow` if a third consumer materializes.

`ConfirmDialog` consumer migration — first subset:

- [x] [`event-slug-change-confirm-dialog.tsx`](../../apps/dashboard/src/modules/events/components/event-slug-change-confirm-dialog.tsx) rewritten as a thin wrapper around `ConfirmDialog`. URL-preview rows live as `children`; props API (`isSubmitting`, `newSlug`, `oldSlug`, `onCancel`, `onConfirm`, `open`) and i18n keys are preserved.
- [x] [`slug-change-confirm-dialog.tsx`](../../apps/dashboard/src/modules/workspaces/settings/components/slug-change-confirm-dialog.tsx) rewritten the same way (workspace URL preview + invitation-links-unaffected note as `children`). Same prop API preserved.
- [x] [`deactivate-workspace-dialog.tsx`](../../apps/dashboard/src/modules/workspaces/settings/components/deactivate-workspace-dialog.tsx) rewritten using `tone="destructive"`, typed-name `Label`/`Input`/helper/error as `children`, `confirmingLabel` for the in-flight "Deactivating…" swap, `confirmDisabled={!valid}` and `confirming={fetching}` for disabled state. All mutation, error, and state logic stays in the dashboard wrapper.

Deferred / out of scope for this subset:

- [`leave-workspace-dialog.tsx`](../../apps/dashboard/src/modules/workspaces/members/components/leave-workspace-dialog.tsx) — currently uses `DestructiveConfirmationDialogContent` from [`drawer-primitives.tsx`](../../apps/dashboard/src/components/drawer/drawer-primitives.tsx) which bakes a member-domain avatar/email entity card. Migrating it requires keeping that card in dashboard (passed as `children`) or extracting it separately; either way it depends on the still-active drawer-primitives work (see §15 decision 10). Deferred.
- [`transfer-ownership-settings-dialog.tsx`](../../apps/dashboard/src/modules/workspaces/settings/components/transfer-ownership-settings-dialog.tsx) — not a `ConfirmDialog` candidate. It is a *form* dialog with select dropdowns and eligibility warnings; out of scope.
- `DraggableListRow` primitive — still requires a third consumer to confirm the props shape (per §6 backlog). Not in this subset.

Remaining acceptance criteria:

- [x] Each migrated dashboard dialog becomes a thin wrapper that supplies translated copy + product behavior to `ConfirmDialog` (3 of 4 candidates done; leave-workspace deferred).
- [x] No visual regression — same v2.5 dialog shell, same i18n keys, same disabled/loading/destructive behavior; the only delta is the deactivate dialog's confirm/cancel buttons now use the primitive's `size="sm"` (4px height shift), bringing them into consistency with the other two slug-change dialogs.
- [x] No new domain semantics added to ui. URL-preview rows and typed-name input stay in the dashboard.
- [x] Boundary + coverage scripts remain green; `pnpm typecheck`, `pnpm lint`, and `pnpm --filter @runsheet/dashboard storybook:test` (60 files / 276 tests) all pass.
- [ ] `leave-workspace-dialog` consumer migration (deferred until drawer-primitives stabilizes).
- [ ] `DraggableListRow` primitive + consumer migration (deferred until a third consumer appears).

### Phase 6 — Storybook hardening

**Tactical plan:** see [`docs/dev/storybook-hardening-plan.md`](storybook-hardening-plan.md) for the full per-component classification, the five-batch order (Quick wins → Create-event → Workspace settings → Members & roles drawers → Billing remaining), required providers/mocks per batch, and the page→view splits each batch needs as a prerequisite.

**Goal:** add the high-value missing dashboard stories listed in §9.3.

Acceptance criteria:

- [ ] At least one story per high-value page/flow listed: create-event, workspace settings, member drawer, role detail, leave-workspace dialog.
- [ ] Stories use existing decorators / MSW handlers from `apps/dashboard/src/storybook/`; no inline duplicated mock objects.
- [ ] Advisory coverage report shows the number of "missing stories" entries decreasing.
- [ ] `pnpm --filter @runsheet/dashboard storybook:test` exits 0.

### Phase 7 — Cleanup

**Status:** ✅ Completed. Final verification pass run; no production code or `packages/ui` changes were necessary. Only delta: one stale flat-path import inside [`docs/superpowers/plans/2026-05-25-create-event-design-fidelity.md`](../superpowers/plans/2026-05-25-create-event-design-fidelity.md) updated from `@runsheet/ui/components/alert-message` to `@runsheet/ui/components/feedback/alert-message` so the example code block in that historical plan stays buildable.

**Goal:** remove duplicates, update imports, refresh docs.

Acceptance criteria:

- [x] No two files implement the same migrated primitive. Verified: `route-pending-state.tsx` and its story are deleted in dashboard; `route-error-state.tsx` and `route-not-found-state.tsx` remain only as i18n + router wrappers around the ui primitives.
- [x] Dashboard imports point at the public `@runsheet/ui/components/<category>/*` paths. Verified via repo-wide grep: zero remaining bare flat-name imports in `apps/` or `packages/`. The only flat-path occurrences are in the two `components.json` shadcn configs (`@runsheet/ui/components/ui` — shadcn primitives, intentional and correct).
- [x] This plan is updated with a "completed phases" note. The §11 completion table now lists Phase 6 and Phase 7 as ✅ Complete.
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm check:storybook-boundaries`, `pnpm check:storybook-coverage`, and `pnpm --filter @runsheet/dashboard storybook:test` (116 files / 457 tests) all green.
- [ ] `pnpm verify` exit 0. **Not green in this environment.** Fails at `@runsheet/dashboard#build` with `VITE_API_URL must be set for production dashboard builds` (asserted by [`apps/dashboard/vite.config.ts:10-17`](../../apps/dashboard/vite.config.ts)). This is environmental — `.env.production` is not committed (per [`apps/dashboard/CLAUDE.md`](../../apps/dashboard/CLAUDE.md), only `.env.example` is) and no `VITE_API_URL` env var is exported in the local shell. The failure is independent of any migration work and reproduces on a clean main checkout without the required env. CI / production builds must pass `VITE_API_URL` via env or a `.env.production` file; that is a deployment concern, not a Phase 7 gate.

Deferred items (carry forward; intentionally not addressed in Phase 7):

- `leave-workspace-dialog` migration to `ConfirmDialog` — depends on the still-active drawer-primitives work (§7, §15 decision 10).
- `DraggableListRow` primitive — needs a third real consumer.
- `create-event-status-pill` story — needs a shell decorator or a render-slot refactor (Storybook-hardening plan §6.2).
- Three billing page→view splits (`billing-settings-page`, `plans-pricing-page`, `billing-success-page`) — larger refactors scoped to a separate PR (Storybook-hardening plan §6.5).
- Account module / auth form stories — explicit out-of-scope for Phase 6/7 (Storybook-hardening plan "Out of scope" section).
- Boundary-script extension to forbid `@runsheet/i18n` / `@tanstack/react-router` / `urql` / `gql.tada` / `@/` imports from `packages/ui/src/**` — §17 open question 6; not in scope here.

---

## 12. First Implementation Batch

Goal: small, reviewable, no domain logic touched, no regressions.

Scope:

1. **Promote `RoutePendingState` to `packages/ui/src/components/pending-state.tsx`.**
   - Source: [`apps/dashboard/src/components/routing/route-pending-state.tsx`](../../apps/dashboard/src/components/routing/route-pending-state.tsx).
   - Target: `packages/ui/src/components/pending-state.tsx`.
   - Move the existing story from [`RoutePendingState.stories.tsx`](../../apps/dashboard/src/components/routing/RoutePendingState.stories.tsx) into a new `pending-state.stories.tsx` next to the ui component (kebab-case to match ui conventions). Default + full-screen states.
   - Dashboard updates: either (a) re-export `PendingState as RoutePendingState` from a thin file, or (b) update all importers and delete the old file. Prefer (b) for cleanliness.
2. **Split `RouteErrorState` into `ErrorState` (ui) + `RouteErrorState` (dashboard wrapper).**
   - New `packages/ui/src/components/error-state.tsx` accepting `title`, `description?`, `icon?`, `actions?`, `fullScreen?`, `tone?: "default" | "danger"`.
   - Colocated `error-state.stories.tsx` with: default, danger, with action button, full-screen.
   - Dashboard [`route-error-state.tsx`](../../apps/dashboard/src/components/routing/route-error-state.tsx) becomes:
     - calls `useTranslation()` for title/body/refresh label,
     - renders `<ErrorState title=… description=… icon={RefreshCwIcon} actions={onRetry && <Button>…</Button>} fullScreen={fullScreen} tone="danger" />`.
3. **Split `RouteNotFoundState`.** Prefer reusing the new `ErrorState` rather than extending `EmptyStateCard`. The 404 "eyebrow" can be a thin `<p>` above the title rendered in the dashboard wrapper (no new ui prop needed). Dashboard wrapper keeps `useTranslation()` and `ButtonLink`.

Out of scope for batch 1 (explicit):

- `drawer-primitives.tsx` (active member work; member-domain specific).
- Any work on the shell, sidebar, topbar, workspace switcher, breadcrumbs, user menu.
- `ButtonLink` (TanStack Router coupled).
- `UnfinishedRouteState` (events-domain coupled).
- `data-table` contract changes.
- `ConfirmDialog` primitive (Phase 3).
- Domain wrappers (`ItemStatusBadge`, `GuestlistStatusBadge`, `BillingStatusBadge`, `WorkspaceAvatar`).

Verification for batch 1:

- [ ] `pnpm check:storybook-boundaries` exits 0.
- [ ] `pnpm check:storybook-coverage` reports the new `pending-state.tsx` and `error-state.tsx` as covered; no strict failures.
- [ ] `pnpm typecheck` exits 0.
- [ ] `pnpm lint` exits 0.
- [ ] Run Storybook locally (`pnpm --filter @runsheet/dashboard storybook`) and confirm the dashboard wrapper stories still render identically and the new ui primitive stories render correctly under both light and dark themes.

---

## 13. Anti-Patterns

Do not:

- **Move stateless components just because they are stateless.** Statelessness ≠ reusability. `event-create-basics-section.tsx` is stateless and not reusable.
- **Move components before a second consumer exists.** Premature abstraction makes primitives leak product-shaped props ("optionalBillingTone", "showAvatarIfEvent…").
- **Put `useTranslation()` in `packages/ui`.** Once a UI primitive depends on i18n, it stops being a primitive.
- **Let `packages/ui` learn about workspace / event / billing / role / permission concepts.** Even a single `if (workspace.…)` in ui is a sign of model leak.
- **Add product-specific escape hatches.** `<EmptyStateCard variant="billingPastDue">` is the wrong direction — the variant belongs in the dashboard wrapper.
- **Duplicate Storybook infrastructure prematurely.** One Storybook per dashboard; consider splitting only when a second consumer arrives or app decorators leak.
- **Chase Storybook coverage for low-value page components.** A page-level story that requires four mocked queries to render two cards is not worth the maintenance cost. Aim for story coverage of meaningful visual states, not file counts.
- **Refactor naming conventions during a migration batch.** PascalCase vs kebab-case story filenames is a separate cleanup PR.
- **Move a component into ui without giving it a story.** Strict coverage will fail; reviewers will not see what changed.
- **Use `--no-verify` to bypass `check:storybook-boundaries` or `check:storybook-coverage`.** A failing script is a real signal.

---

## 14. Risks and Mitigations

| Risk | Mitigation |
| --- | --- |
| Over-generalizing too early (props grow over time, primitive becomes domain-shaped) | Require two real consumers before promotion (§4). Refuse "optional product props" reviews. |
| Breaking dashboard imports during a move | Use a deletion + import-update sweep in one PR; rely on `pnpm typecheck` to catch missed importers. |
| Storybook provider mismatch (UI stories accidentally depend on `withAppProviders`) | UI primitive stories must not import from `apps/dashboard/src/storybook/`. Reviewer-enforced today; future script extension. |
| UI package leaking product semantics | The promotion checklist (§4) forbids it; review-time check on first PR of each phase. |
| i18n/copy ownership confusion | §3.4 explicit i18n ownership rule. If reviewers see `useTranslation()` introduced in `packages/ui`, block the PR. |
| CSS / Tailwind token drift between ui and dashboard | Both consume `@runsheet/ui/styles.css` already; do not duplicate token definitions in dashboard CSS. |
| Duplicate components after migration | Phase 7 includes a duplicate sweep. Always delete the old file in the same PR that adds the new one. |
| Accidental circular dependencies | Reviewer + `pnpm typecheck`. None expected since ui has no upstream dependency on dashboard. |
| `drawer-primitives.tsx` merge churn if migrated during active work | Plan explicitly defers any drawer migration (§7, §12). |
| Storybook Vitest runner failures during migration | Run `pnpm --filter @runsheet/dashboard storybook:test` locally for any batch that touches story files. |
| Reverse import direction (`packages/ui` → `apps/dashboard`) ever introduced | `pnpm typecheck` will fail because the tsconfig path alias doesn't exist; reviewers should still catch the intent. |

---

## 15. Decision Records

1. **Statelessness ≠ promotion.** A component is eligible for `packages/ui` only when it has no app/feature semantics *and* a second consumer is in view.
2. **Reusable and app-agnostic means `packages/ui`.** This is the only criterion that justifies promotion; statelessness alone is not.
3. **Domain wrappers stay near the domain.** `ItemStatusBadge`, `GuestlistStatusBadge`, `BillingStatusBadge`, `<Domain>EmptyState`, `WorkspaceAvatar` are correctly placed; they will not move.
4. **Stories are required for public UI exports.** Strict coverage scope is `packages/ui/src/components/*.tsx` direct children.
5. **Dashboard stories are product-state stories, not design-system stories.** UI primitive stories must not depend on `withAppProviders`, MSW, or the router.
6. **`packages/ui` must not depend on `apps/dashboard`.** Today this is structural (no path alias, no dependency); reviewers must keep it that way.
7. **`packages/ui` must not depend on `@runsheet/i18n`.** Copy is a prop. Wrappers in dashboard hold i18n.
8. **One Storybook today; future host is `apps/storybook`.** `apps/dashboard/.storybook/` renders both dashboard and ui stories. Re-evaluate when `apps/admin` or `apps/external` has meaningful Storybook coverage — at that point the runtime moves to `apps/storybook` (host/composition only; app-specific decorators/mocks stay per-app, stories stay colocated). `apps/marketing` is not expected to consume product UI and does not trigger the move. The existence of `packages/ui` alone is not a trigger either. See §9.1.1.
9. **No new test runner in `packages/ui`.** Tests for ui = stories + the Storybook Vitest runner. Pure logic with branching should live in `.ts` helpers (in either package) and be unit-tested directly.
10. **`drawer-primitives.tsx` is deferred.** Active edits to that file (`02bed44e Update drawer-primitives.tsx` is the most recent commit on the file) make any extraction now likely to cause merge churn. Extract only when a clean, member-free subset is obvious.
11. **`packages/ui/src/components/` is categorized into four subfolders, not flat.** As of Phase 2: `feedback/`, `forms/`, `data-display/`, `layout/`, plus the existing vendor-shaped `ui/` for shadcn primitives. Taxonomy matches the canonical Storybook sort order and the story-title prefixes already used by every existing ui story; no fifth category is introduced casually. Adding a new component means picking one of the four; if none fits, raise it as a structural decision before adding the file.

---

## 16. Concrete Examples

### 16.1 `StatusBadge` (already correct — the pattern to imitate)

**ui primitive** ([`packages/ui/src/components/status-badge.tsx`](../../packages/ui/src/components/status-badge.tsx)):

```tsx
export const StatusBadge = ({ label, tone = "neutral", dot = true, variant = "soft", className, ...props }: StatusBadgeProps) => (
  <Badge variant={variant === "outline" ? "outline" : "ghost"} className={cn("font-medium", /* …token classes by tone… */)} {...props}>
    {dot ? <span className={cn("size-1.5 rounded-full", DOT_TONE_CLASSES[tone])} aria-hidden="true" /> : null}
    {label}
  </Badge>
);
```

**dashboard wrapper** ([`apps/dashboard/src/modules/items/components/item-status-badge.tsx`](../../apps/dashboard/src/modules/items/components/item-status-badge.tsx)):

```tsx
export const ItemStatusBadge = ({ status, className }: { status: ItemStatus; className?: string }) => {
  const t = useTranslation();
  const active = status === "ACTIVE";
  return (
    <StatusBadge
      label={active ? t("items.status.active") : t("items.status.archived")}
      tone={active ? "success" : "neutral"}
      variant="outline"
      className={cn("h-[18px] px-2 text-or leading-none", className)}
    />
  );
};
```

The same pattern applies to `GuestlistStatusBadge`, `BillingStatusBadge`, `ActiveStatusBadge`, `PendingInviteStatusBadge`.

### 16.2 Routing error/empty split (planned for batch 1)

**ui primitive** (new `packages/ui/src/components/error-state.tsx`, sketch):

```tsx
type ErrorStateProps = {
  title: ReactNode;
  description?: ReactNode | undefined;
  icon?: ReactNode | undefined;
  actions?: ReactNode | undefined;
  fullScreen?: boolean | undefined;
  tone?: "default" | "danger" | undefined;
  className?: string | undefined;
};

export const ErrorState = ({ title, description, icon, actions, fullScreen = false, tone = "default", className }: ErrorStateProps) => (
  <div role="alert" className={cn(fullScreen ? "flex min-h-svh w-full items-center justify-center bg-background px-6" : "flex w-full items-center justify-center py-16", className)}>
    <div className="flex max-w-sm flex-col items-center text-center">
      {icon ? <div className={cn("mb-4 flex size-12 items-center justify-center rounded-md", tone === "danger" ? "bg-status-red-soft text-destructive" : "bg-muted text-muted-foreground")}>{icon}</div> : null}
      <h1 className="text-base font-semibold text-foreground">{title}</h1>
      {description ? <p className="mt-2 text-sm leading-body text-text-3">{description}</p> : null}
      {actions ? <div className="mt-4">{actions}</div> : null}
    </div>
  </div>
);
```

**dashboard wrapper** (rewrite of [`route-error-state.tsx`](../../apps/dashboard/src/components/routing/route-error-state.tsx), sketch):

```tsx
export const RouteErrorState = ({ message, onRetry, fullScreen = false }: Props) => {
  const t = useTranslation();
  return (
    <ErrorState
      title={t("errors.sessionUnavailableTitle")}
      description={message ?? t("errors.sessionUnavailableBody")}
      icon={<RefreshCwIcon aria-hidden="true" />}
      fullScreen={fullScreen}
      tone="danger"
      actions={onRetry ? (
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
          {t("common.refresh")}
        </Button>
      ) : null}
    />
  );
};
```

### 16.3 Why there is no `EntityAvatar` in `packages/ui`

The shadcn [`Avatar`](../../packages/ui/src/components/ui/avatar.tsx) primitive plus the existing helpers `getAvatarInitials` and `seedToColors` (`@runsheet/ui/lib/seed`) are the API. The composition is four lines of JSX and is already documented in [`packages/ui/CLAUDE.md`](../../packages/ui/CLAUDE.md):

```tsx
<Avatar role="img" aria-label={name} className="size-9">
  <AvatarImage src={imageUrl ?? undefined} alt="" />
  <AvatarFallback style={seedToColors(seed)}>
    {getAvatarInitials(name)}
  </AvatarFallback>
</Avatar>
```

Adding an `EntityAvatar` wrapper in `packages/ui` would bundle this composition with no behavioral gain, exactly the anti-pattern §13 warns about. Domain wrappers like [`WorkspaceAvatar`](../../apps/dashboard/src/components/data-display/workspace-avatar.tsx) — and any future `MemberAvatar` / `EventAvatar` — stay in dashboard and compose the primitives directly.

---

## 17. Open Questions

These are the only questions that genuinely affect implementation and are worth a decision before the next phase starts (Phase 1 is complete; Phase 2 is a mechanical restructure; Phase 3 onward introduces new primitives):

1. **Single barrel export from `packages/ui`?** Today the package exposes per-file paths (`./components/<name>`) via the exports map. Should we add a barrel index for ergonomics? **Recommendation:** no — per-file paths preserve tree-shaking and make breakage diff-able. Keep as is.
2. **Where do stories live?** Today both packages use colocated stories. Should `packages/ui` ever move to a `stories/` folder? **Recommendation:** no — colocation is working and matches the coverage script's expectations.
3. **Should dashboard product stories count toward `packages/ui` coverage?** They never have. **Recommendation:** keep coverage scope as-is (strict only for `packages/ui/src/components/*.tsx` direct children, advisory for dashboard). Don't conflate the two.
4. **When do `apps/admin` and `apps/external` land?** The roadmap names them (§8.4) but they do not yet exist. Their arrival sets the bar for primitive promotion (`packages/ui`) and triggers the Storybook host move (§9.1.1). Until then, the bar for promotion stays high — two consumers must be visible, not hypothetical. `apps/marketing` is not expected to be a meaningful consumer of product UI.
5. **Should `use-autosave-form` ever move to ui?** Only if `packages/ui` accepts a `react-hook-form` peer dependency and a second consumer appears. Currently the answer is no.
6. **Should the boundary script be extended to forbid `@runsheet/i18n`, `@tanstack/react-router`, `urql`, `gql.tada`, and `@/` imports from `packages/ui/src/**`?** **Recommendation:** add it in a follow-up PR (not in this plan) — small surface area, easy to verify against current state.
7. **Final app naming for the external/attendee-briefings app.** The working name is `apps/external`. Confirm whether that is the final name or whether an alternative (e.g. `apps/attendee`, `apps/briefings`) is preferred before scaffolding starts.
8. **`apps/storybook` composition strategy: pull vs push?** When the host is created, should `apps/storybook/.storybook/main.ts` import each app's story glob directly (host-pull model), or should each app expose its own story glob / Storybook config that the host composes (app-push model)? The push model is easier to extend per app but adds per-app boilerplate; the pull model is simpler initially. Decide before the host lands.
9. **Should shared Storybook utilities ever move to `packages/storybook`?** While only `apps/dashboard/src/storybook/` exists, app-local is correct. Once a second app needs the same factories / decorator shape, evaluate promoting only the genuinely shared utilities to a `packages/storybook` package. Do not pre-create it.

---

## Appendix A: Verified inventory snapshots

- `packages/ui/src/components/ui/` count: **30 shadcn primitives** (verified via `ls | wc -l`).
- `packages/ui/src/components/*.stories.tsx`: **9** stories.
- `apps/dashboard/src/**/*.stories.tsx`: **49** stories.
- Modules under `apps/dashboard/src/modules/` (verified): `account`, `auth`, `events`, `files`, `guestlists`, `invite`, `items`, `workspaces`.
- Workspaces submodules (verified): `access`, `activity`, `api`, `billing`, `components`, `context`, `invitations`, `lib`, `members`, `roles`, `settings`.
- `apps/dashboard/src/components/` subfolders (verified): `data-display`, `drawer`, `form`, `layout`, `routing`, `shell`.
- Most recent git log entry for `apps/dashboard/src/components/drawer/drawer-primitives.tsx`: `02bed44e Update drawer-primitives.tsx` (file is under active maintenance).
