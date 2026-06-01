---
name: runsheet-dashboard-surface
description: Conventions for Runsheet dashboard routes, components, gql.tada hooks, and design tokens. Use when editing apps/dashboard/src.
paths: apps/dashboard/src/**
---

Building a dashboard surface — full rules in `docs/dev/operating-manual.md` §9–§10, `apps/dashboard/AGENTS.md`, and `packages/ui/AGENTS.md`:

- TanStack Router file routes own URL/search/loaders and compose module components. `routeTree.gen.ts` is generated — never hand-edit.
- gql.tada documents live in `src/graphql/{fragments,queries,mutations}`; queries pass referenced fragments in the second-argument array. Hooks under `src/modules/<domain>/api/use-<thing>.ts` are the only importers of operation constants; components import hooks only.
- Permission-aware UI is convenience only — backend authorization is authoritative. Implement loading/empty/error states.
- Copy goes through `@runsheet/i18n`; default to shadcn-named tokens (`bg-background`, `text-foreground`), reaching for v2.5 utilities only when shadcn vocabulary does not cover the concept.
- Dashboard tests are Vitest unit tests for pure helpers (`*.test.ts`) only — no React Testing Library, jsdom, `render()`, or `*.test.tsx`. After GraphQL/route changes run `pnpm codegen`.
