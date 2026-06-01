import { useTranslation } from "@runsheet/i18n";
import { Kbd } from "@runsheet/ui/components/ui/kbd";
import { DataTable, useDataTable } from "@runsheet/ui/data-table";
import { Link } from "@tanstack/react-router";
import { PlusIcon } from "lucide-react";
import { useMemo } from "react";
import { ButtonLink } from "@/components/routing/button-link";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import {
  type EventsIndexEvent,
  useEventsIndexQuery,
} from "@/modules/events/api/use-events-index-query";
import {
  getEventsEmptyStateIcon,
  useEventsEmptyState,
} from "@/modules/events/components/events-empty-state";
import { EventsMobileRow } from "@/modules/events/components/events-mobile-row";
import { useEventsTableColumns } from "@/modules/events/components/events-table-columns";
import { EventsToolbar } from "@/modules/events/components/events-toolbar";
import {
  type EventListSearch,
  type EventListView,
  hasActiveEventListFilters,
} from "@/modules/events/lib/event-list-search";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

type EventsIndexPageProps = {
  search: EventListSearch;
  workspace: ActiveWorkspace;
  onSearchChange: (search: EventListSearch) => void;
};

/** Workspace-scoped Events index page. */
export const EventsIndexPage = ({
  search,
  workspace,
  onSearchChange,
}: EventsIndexPageProps) => {
  const t = useTranslation();
  const columns = useEventsTableColumns();
  const events = useEventsIndexQuery({
    workspaceSlug: workspace.slug,
    search,
    enabled: workspace.slug.length > 0,
  });
  const table = useDataTable<EventsIndexEvent, EventListSearch["sort"]>({
    name: "events",
    rows: events.rows,
    columns,
    totalCount: events.totalCount,
    isInitialLoading: events.isInitialLoading,
    error: events.error,
    sorting: {
      key: search.sort,
      direction: search.dir,
    },
    onSortingChange: (sorting) => {
      onSearchChange({
        ...search,
        sort: sorting.key,
        dir: sorting.direction,
      });
    },
    refetch: events.refetch,
    getRowId: (event) => event.id,
    rowComponent: Link,
    getRowProps: (event) => ({
      to: "/$workspaceSlug/events/$eventSlug",
      params: { workspaceSlug: workspace.slug, eventSlug: event.slug },
    }),
    mobileRow: ({ row }) => <EventsMobileRow event={row} />,
    mobileRowClassName: "px-5 py-3.5 md:px-6 md:py-7",
  });
  const isFiltered = hasActiveEventListFilters(search);
  const emptyState = useEventsEmptyState({
    workspaceSlug: workspace.slug,
    search,
    onSearchChange,
  });
  const tabCounts = useMemo(
    () =>
      getEventTabCounts(events.rows, search, events.totalCount ?? undefined),
    [events.rows, search, events.totalCount],
  );

  return (
    <DataTable.Root
      instance={table}
      variant="card"
      className="-mx-4 gap-0 md:mx-0 md:gap-5"
    >
      <EventsPageHeader workspaceSlug={workspace.slug} />
      <EventsToolbar
        search={search}
        onSearchChange={onSearchChange}
        tabCounts={tabCounts}
      />
      <DataTable.Body>
        <DataTable.ErrorState
          title={t("events.index.error.title")}
          description={(error) => getErrorDescription(error, t)}
          retryLabel={t("common.refresh")}
        />
        <DataTable.EmptyState
          isFiltered={isFiltered}
          icon={getEventsEmptyStateIcon(isFiltered)}
          empty={emptyState.empty}
          filtered={emptyState.filtered}
        />
        <DataTable.Table />
      </DataTable.Body>
      <EventsTableFooter
        rows={table.rows}
        totalCount={table.totalCount}
        isHidden={
          table.isInitialLoading ||
          Boolean(table.error) ||
          table.rows.length === 0
        }
        hasNextPage={events.hasNextPage}
        isLoadingMore={events.isLoadingMore}
        onLoadMore={events.loadMore}
      />
    </DataTable.Root>
  );
};

const EventsPageHeader = ({ workspaceSlug }: { workspaceSlug: string }) => {
  const t = useTranslation();

  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3.5 md:p-0">
      <div>
        <h1 className="text-heading font-semibold leading-tight tracking-tight text-foreground md:text-2xl">
          {t("events.index.title")}
        </h1>
        <p className="mt-1 hidden text-sm text-text-2 md:block">
          {t("events.index.subtitle")}
        </p>
      </div>
      <ButtonLink
        to="/$workspaceSlug/events/new"
        params={{ workspaceSlug }}
        size="sm"
        className="h-9 w-fit rounded-lg px-3 text-sm md:h-8 md:px-2.5"
      >
        <PlusIcon data-icon="inline-start" aria-hidden="true" />
        <span className="md:hidden">{t("events.index.actions.new")}</span>
        <span className="hidden md:inline">
          {t("events.index.actions.create")}
        </span>
        <Kbd className="ml-1 hidden bg-primary/15 text-primary-foreground/80 md:inline-flex">
          C
        </Kbd>
      </ButtonLink>
    </div>
  );
};

const EventsTableFooter = ({
  rows,
  totalCount,
  isHidden,
  hasNextPage,
  isLoadingMore,
  onLoadMore,
}: {
  rows: readonly EventsIndexEvent[];
  totalCount: number | null;
  isHidden: boolean;
  hasNextPage: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => Promise<void>;
}) => {
  const t = useTranslation();
  if (isHidden) return null;

  const footerDisplayClassName = hasNextPage ? "flex" : "hidden md:flex";

  return (
    <DataTable.Footer
      className={`${footerDisplayClassName} flex-col gap-3 px-5 py-4 md:px-0 md:py-0 sm:flex-row sm:items-center sm:justify-between`}
    >
      <span>
        {t("events.index.summary", {
          shown: rows.length,
          total: totalCount ?? rows.length,
        })}
      </span>
      <DataTable.LoadMore
        hasMore={hasNextPage}
        isLoading={isLoadingMore}
        onLoadMore={onLoadMore}
        label={t("events.index.actions.loadMore")}
        loadingLabel={t("common.loading")}
      />
    </DataTable.Footer>
  );
};

const getErrorDescription = (
  error: unknown,
  t: ReturnType<typeof useTranslation>,
): string => {
  const appError = coerceAppError(error);
  return appError
    ? t(getSafeAppErrorMessageKey(appError))
    : t("events.index.error.description");
};

const getEventTabCounts = (
  events: readonly EventsIndexEvent[],
  search: EventListSearch,
  totalCount: number | undefined,
): Partial<Record<EventListView, number>> | undefined => {
  if (typeof totalCount !== "number") return undefined;

  if (search.view !== "all" || search.search || events.length !== totalCount) {
    return { [search.view]: totalCount };
  }

  const counts: Record<EventListView, number> = {
    all: totalCount,
    draft: 0,
    upcoming: 0,
    active: 0,
    past: 0,
    archived: 0,
  };

  for (const event of events) {
    if (event.status === "ARCHIVED") {
      counts.archived += 1;
    } else if (event.status === "DRAFT") {
      counts.draft += 1;
    } else if (event.scheduleState === "UPCOMING") {
      counts.upcoming += 1;
    } else if (event.scheduleState === "PAST") {
      counts.past += 1;
    } else {
      counts.active += 1;
    }
  }

  return counts;
};
