export * from "./components/data-table";
export * from "./components/data-table-active-filters";
export * from "./components/data-table-empty";
export * from "./components/data-table-error";
export * from "./components/data-table-group";
export * from "./components/data-table-load-more";
export * from "./components/data-table-loading";
export * from "./components/data-table-page-pagination";
export * from "./components/data-table-toolbar";
export * from "./hooks/use-data-table";
export type { DataTableGroupingState } from "./hooks/use-data-table-grouping";
export * from "./lib/constants";
export * from "./lib/grouping";
export * from "./lib/types";
export * from "./lib/virtualization";

import {
  Body,
  Cell,
  Content,
  Footer,
  Header,
  HeaderCell,
  Root,
  Row,
  Skeleton,
  Table,
} from "./components/data-table";
import {
  ActiveFilters,
  FilterChip,
} from "./components/data-table-active-filters";
import { EmptyState } from "./components/data-table-empty";
import { ErrorState } from "./components/data-table-error";
import { Group, GroupHeader } from "./components/data-table-group";
import { LoadMore } from "./components/data-table-load-more";
import { Loading } from "./components/data-table-loading";
import { PagePagination } from "./components/data-table-page-pagination";
import { SearchInput, Tabs, Toolbar } from "./components/data-table-toolbar";

/** Namespace export for composing data-table primitives with dot notation. */
export const DataTable = {
  Root,
  Toolbar,
  SearchInput,
  Tabs,
  ActiveFilters,
  FilterChip,
  Content,
  Body,
  Table,
  Skeleton,
  Header,
  HeaderCell,
  Row,
  Cell,
  EmptyState,
  ErrorState,
  Error: ErrorState,
  LoadMore,
  PagePagination,
  Group,
  GroupHeader,
  Loading,
  Footer,
};
