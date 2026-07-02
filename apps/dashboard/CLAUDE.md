# @runsheet/dashboard — UI guidance

Before building any view, read [`packages/ui/CLAUDE.md`](../../packages/ui/CLAUDE.md) (token map, component catalog, anti-patterns) and the v2.5 spec at [`docs/designs/design-system.md`](../../docs/designs/design-system.md).

Default token vocabulary is shadcn-named (`bg-background`, `text-foreground`, `border-border`, `bg-primary`) — those auto-switch between light operator-v2.5 and dark Linear-marketing themes. Reach for v2.5-only utilities (`text-text-1..4`, `bg-status-*`, `bg-sb-*`, `bg-brand-soft`) when the operator-app concept has no shadcn counterpart.

## API endpoint configuration

The dashboard talks to one API origin per build. `VITE_API_URL` is the **base** origin (no trailing slash, no path). `src/lib/env.ts` derives `graphqlUrl` (`${apiUrl}/graphql`) and `refreshUrl` (`${apiUrl}/auth/refresh`) from it — never read `VITE_API_URL` directly elsewhere.

Vite mode selects the env file when it exists:

- `pnpm dev` → `.env` if present, otherwise the in-code default `http://localhost:3000`.
- `pnpm --filter @runsheet/dashboard build` → `.env.production` if present.
- `pnpm --filter @runsheet/dashboard build:staging` → `.env.staging` if present.

Only `.env.example` is committed. `.env`, `.env.local`, and `.env.<mode>.local` are gitignored for personal overrides. Anything behind a `VITE_` prefix is inlined into the browser bundle — never put secrets there.

## Frontend architecture

Use this default structure:

```txt
src/
  app/          # providers, router setup, bootstrap, app-wide wiring
  routes/       # TanStack route files and route-level composition
  modules/      # product/domain implementation
  components/   # reusable app-level layout/routing/display only
  graphql/      # gql.tada fragments, queries, mutations
  lib/          # cross-cutting browser/client helpers
```

`routes/` owns URL hierarchy, `createFileRoute`, route options, search
validation, auth redirects, loading/error/not-found configuration, and light
composition. Do not add a default `pages/` layer; route files may compose
module components directly. If a route becomes large, extract route-local
helpers or move domain behavior into `modules/<domain>/`.

`modules/<domain>/` owns domain API hooks, components, hooks, and module-local
helpers. GraphQL documents stay in `src/graphql/*`; module API hooks are the
import boundary for operations. Avoid imports between unrelated modules. If two
modules need the same behavior, move it to `lib/`, `components/`, `graphql/`,
or a clearly named shared module.

Large module views should split into a small container plus focused sibling
files: headers/toolbars/tables/modal bodies live in component files, while the
container owns fetching, permissions, URL/search state, and callbacks. Extract
pure sorting/parsing/dirty-state helpers to `lib/*.ts` and test those directly;
do not add frontend service/model layers.

Shared shells belong in parent layout routes with `<Outlet />`. For example,
`routes/_auth/route.tsx` owns `<AuthLayout><Outlet /></AuthLayout>`, and child
routes such as login/register/invite compose their module components directly.

`RouteShellResolverContext` is only for deriving shell metadata (title,
document title, breadcrumbs, actions) from route matches. Keep product behavior
and data fetching in route loaders or module components.

Vite keeps TanStack Router `autoCodeSplitting: true`. Vendor `manualChunks`
live in `vite.config.ts` (`dashboardManualChunks`); do not extend them unless
measured build output proves a real bundle issue. `src/routeTree.gen.ts`
is generated and committed, never edited by hand.

## Testing

Dashboard tests are Vitest-only unit tests for simple pure frontend helpers.
Co-locate them beside the helper as `*.test.ts`. Do not add `*.test.tsx`,
component tests, JSX/render assertions, jsdom, React Testing Library, route
integration tests, or MSW for the dashboard.

Component-level coverage lives in Storybook stories instead. `@storybook/addon-vitest`
runs those stories as browser tests via `pnpm --filter @runsheet/dashboard storybook:test`.

## UI component optimization with Storybook

When improving UI components, use Storybook as the source of truth for isolated
visual states. The repeatable workflow lives in
[`.claude/skills/ui-component-audit/SKILL.md`](../../.claude/skills/ui-component-audit/SKILL.md);
the per-state checklist lives in
[`docs/storybook-component-checklist.md`](../../docs/storybook-component-checklist.md).

Storybook runs in this app only — there is no second instance elsewhere in the
monorepo. The Storybook config lives in `.storybook/`, and `main.ts` already
registers `@storybook/addon-docs`, `@storybook/addon-a11y`,
`@storybook/addon-vitest`, `@storybook/addon-themes`, `@storybook/addon-mcp`,
and `msw-storybook-addon`.

**MCP**: [`.mcp.json`](../../.mcp.json) registers two servers used by the
audit workflow:

- `storybook` → `http://localhost:6006/mcp` (HTTP). Only responds while
  `pnpm --filter @runsheet/dashboard storybook` is running.
- `playwright` → `npx @playwright/mcp@latest` (stdio). No install required;
  pulled on first invocation.

**Viewports**: `.storybook/preview.tsx` defines six named viewports for
audits. Always walk all six for stories under review:

- `mobileSm` 320px
- `mobileLg` 414px
- `tablet` 768px
- `desktop` 1024px
- `desktopLg` 1440px
- `ultrawide` 1920px

**Audit rules** (full list in the skill):

1. Inspect the component file and its colocated `*.stories.tsx` first.
2. Read [`packages/ui/CLAUDE.md`](../../packages/ui/CLAUDE.md) and
   [`docs/designs/design-system.md`](../../docs/designs/design-system.md) for
   the canonical token vocabulary.
3. Prefer shadcn-named utilities; reach for v2.5-only utilities
   (`text-text-1..4`, `bg-status-*`, `bg-sb-*`, `bg-brand-soft`) only when the
   operator-app concept has no shadcn counterpart.
4. Do not change the public component API unless explicitly requested.
5. Do not remove existing behavior.
6. Keep TypeScript strict — no `any`.
7. Update or add stories when a missing visual state blocks proper validation.
8. Per the "Testing" section above: never introduce `*.test.tsx`, jsdom, or
   React Testing Library. Story states are the sanctioned component-test
   surface here.

**Validation commands** (use the project-native names — do not introduce
`test:storybook` or `build-storybook` aliases):

- `pnpm --filter @runsheet/dashboard typecheck`
- `pnpm lint`
- `pnpm --filter @runsheet/dashboard storybook:test`
- `pnpm --filter @runsheet/dashboard storybook:build`
- `pnpm verify:fast`

After changes, summarize: changed files, stories inspected, fixes applied,
commands run, remaining risks.
