# `@runsheet/ui/data-table`

Generic, app-agnostic table shell. The package gives consumers the visual chrome of a v2.5 operator-app table (toolbar, search, tabs, active filters, header, rows, mobile row override, pagination, empty/loading/error/group states, footer) and a hook for managing local table state. Domain-specific concerns — GraphQL, URL/search state, permissions, column definitions for product entities — stay in the consuming app.

## Public surface

One import path: `@runsheet/ui/data-table`. Two equivalent shapes:

```ts
// Named exports (good for tree-shaking when only a few primitives are used)
import { Root, Body, Cell, EmptyState, useDataTable } from "@runsheet/ui/data-table";
import type { DataTableColumnDef, DataTableInstance } from "@runsheet/ui/data-table";

// Namespaced object (good for composing many primitives in one component)
import { DataTable, useDataTable } from "@runsheet/ui/data-table";
import type { DataTableColumnDef } from "@runsheet/ui/data-table";

<DataTable.Root>
  <DataTable.Toolbar>…</DataTable.Toolbar>
  <DataTable.Content>
    <DataTable.Table>
      <DataTable.Header>…</DataTable.Header>
      <DataTable.Body>…</DataTable.Body>
    </DataTable.Table>
  </DataTable.Content>
</DataTable.Root>
```

The namespace and named exports are kept in sync in [`index.ts`](./index.ts). Do not deep-import from `@runsheet/ui/data-table/components/*` — those are internal paths.

### Primitives exposed under `DataTable.*`

`Root`, `Toolbar`, `SearchInput`, `Tabs`, `ActiveFilters`, `FilterChip`, `Content`, `Body`, `Table`, `Skeleton`, `Header`, `HeaderCell`, `Row`, `Cell`, `EmptyState`, `ErrorState` (alias `Error`), `LoadMore`, `PagePagination`, `Group`, `GroupHeader`, `Loading`, `Footer`.

### Hook

`useDataTable<TRow, TSort extends string = string>(options)` — returns a `DataTableInstance<TRow, TSort>` plus state helpers. Manages local sorting and the skeleton-row count. Does not fetch data; consumers feed it `rows`, `totalCount`, `isInitialLoading`, `error`, and a `refetch?` callback.

### Types

`DataTableColumnDef`, `DataTableColumnAlign`, `DataTableColumnSkeleton`, `DataTableInstance`, `DataTableRowRenderProps`, `DataTableSorting`, `DataTableSortDirection`, `DataTableVariant`. All generic over the consumer's row type. See [`lib/types.ts`](./lib/types.ts) for the canonical definitions.

## What belongs in `data-table`

- Visual primitives (markup, spacing, dividers, hover states, density rules).
- Generic interactions: sort indicator, header click-to-sort, mobile-row override, skeleton row counting, group headers.
- Generic state surfaces: empty, error, loading, load-more, pagination.
- Generic types parameterized by `TRow` / `TSort`.

## What must stay in dashboard modules (or any other app)

- GraphQL documents, `gql.tada` operations, urql hooks.
- URL/search-param state (e.g. TanStack Router `useSearch`, sort param sync).
- Permission gating (`canX`, `canViewMembers`, etc.).
- Workspace / event / billing / role / member semantics.
- Translated copy via `@runsheet/i18n` — column headers, empty-state titles, button labels are all passed in by consumers.
- Column definitions for product entities (e.g. an `Event` row's "Name" / "Status" / "Dates" columns).
- Toast notifications, mutation handlers, optimistic UI for product mutations.

In short: `data-table` knows how to *render* a table. Each consuming module knows *what* its table contains and *why*.

## Allowed generic-shell usage

```tsx
// apps/dashboard/src/modules/<domain>/components/<domain>-table-columns.tsx
import { useTranslation } from "@runsheet/i18n";
import type { DataTableColumnDef } from "@runsheet/ui/data-table";

export const useDomainColumns = (): DataTableColumnDef<DomainRow>[] => {
  const t = useTranslation();
  return [
    { id: "name", header: t("domain.table.name"), cell: ({ row }) => row.name },
    { id: "status", header: t("domain.table.status"), cell: ({ row }) => <DomainStatusBadge status={row.status} /> },
  ];
};
```

```tsx
// apps/dashboard/src/modules/<domain>/components/<domain>-list-page.tsx
import { DataTable, useDataTable } from "@runsheet/ui/data-table";

const table = useDataTable({ rows, columns, totalCount, isInitialLoading, error, getRowId: (row) => row.id });

return (
  <DataTable.Root>
    <DataTable.Toolbar>…</DataTable.Toolbar>
    <DataTable.Content>{/* render via table instance */}</DataTable.Content>
  </DataTable.Root>
);
```

## Disallowed app-specific leakage

Any of the following inside `packages/ui/src/data-table/**` should be rejected at review:

- `import { useQuery } from "urql"` or any other GraphQL client call.
- `import { useRouter, Link, useSearch } from "@tanstack/react-router"`.
- `import { useTranslation } from "@runsheet/i18n"`.
- Column definitions for specific entities (e.g. `eventNameColumn`, `memberRoleColumn`). If two modules want similar column logic, share that *inside the dashboard* (`apps/dashboard/src/modules/<domain>/components/*-table-columns.tsx`), not in `data-table`.
- `if (workspace.…)` / `if (event.…)` branches or any reference to dashboard contexts.
- Hardcoded copy strings ("No results", "Loading…"). All copy is a `ReactNode` prop on the relevant primitive (`EmptyState`, `ErrorState`, `Loading`, etc.).
- Permission checks (`canViewX`, role filtering, etc.).

A future extension of [`scripts/check-storybook-boundaries.mjs`](../../../../scripts/check-storybook-boundaries.mjs) could mark these as forbidden imports inside `packages/ui/src/**`; today they are reviewer-enforced.

## Verified state (Phase 4)

- Zero forbidden imports inside `packages/ui/src/data-table/`: no `@/...`, no dashboard imports, no `@runsheet/i18n`, no `@tanstack/react-router`, no `urql`, no `gql.tada`.
- All current dashboard consumers (events index, events table columns, events toolbar, members list page/table/toolbar, role detail assigned-users tab) import only from the public `@runsheet/ui/data-table` path; no deep-imports.
- No `data-table` files moved or modified in Phase 4; this README is the entire deliverable.
