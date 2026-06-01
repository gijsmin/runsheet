import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { RefreshCwIcon } from "lucide-react";
import type { ComponentProps } from "react";
import {
  ActivityEmptyState,
  ActivityTimelineSkeleton,
} from "@/modules/workspaces/activity/components/activity-empty-state";
import {
  ActiveFilterChips,
  ActivityFilterControls,
} from "@/modules/workspaces/activity/components/activity-filter-bar";
import { ActivityFilterSheet } from "@/modules/workspaces/activity/components/activity-filter-sheet";
import type { ActorOption } from "@/modules/workspaces/activity/components/activity-row";
import { ActivityTimeline } from "@/modules/workspaces/activity/components/activity-timeline";
import {
  type ActivityFormatContext,
  EMPTY_WORKSPACE_ACTIVITY_FILTERS,
  removeWorkspaceActivityFilterChip,
  type WorkspaceActivityFilterChip,
  type WorkspaceActivityFilters,
} from "@/modules/workspaces/activity/lib/activity-feed";

type ActivityTimelineGroups = ComponentProps<typeof ActivityTimeline>["groups"];

type WorkspaceActivityViewProps = {
  workspaceSlug: string;
  filters: WorkspaceActivityFilters;
  onFiltersChange: (filters: WorkspaceActivityFilters) => void;
  actorOptions: readonly ActorOption[];
  actorOptionsById: ReadonlyMap<string, ActorOption>;
  activeChips: readonly WorkspaceActivityFilterChip[];
  isFiltered: boolean;
  groups: ActivityTimelineGroups;
  formatContext: ActivityFormatContext;
  mobileFiltersOpen: boolean;
  onMobileFiltersOpenChange: (open: boolean) => void;
  fetching: boolean;
  hasRows: boolean;
  invalidDateRange: boolean;
  errorMessage: string | null;
  hasNextPage: boolean;
  loadingMore: boolean;
  onRefresh: () => void;
  onLoadMore: () => void;
};

/**
 * Workspace activity timeline view. Renders header, filters, empty/loading/
 * error states, and the timeline from resolved props. The matching container
 * `WorkspaceActivityPage` owns the activity/members/roles GraphQL hooks plus
 * the chip/group/actor derivations.
 */
export const WorkspaceActivityView = ({
  workspaceSlug,
  filters,
  onFiltersChange,
  actorOptions,
  actorOptionsById,
  activeChips,
  isFiltered,
  groups,
  formatContext,
  mobileFiltersOpen,
  onMobileFiltersOpenChange,
  fetching,
  hasRows,
  invalidDateRange,
  errorMessage,
  hasNextPage,
  loadingMore,
  onRefresh,
  onLoadMore,
}: WorkspaceActivityViewProps) => {
  const t = useTranslation();

  return (
    <div className="flex w-full flex-col gap-4 py-5 md:py-0">
      <header className="flex flex-col gap-3 px-1 md:px-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-heading font-semibold leading-tight text-foreground">
              {t("workspaceActivity.title")}
            </h1>
            <p className="mt-1 text-sm leading-5 text-text-3">
              {t("workspaceActivity.subtitle")}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 md:hidden">
            <ActivityFilterSheet
              open={mobileFiltersOpen}
              onOpenChange={onMobileFiltersOpenChange}
              actorOptions={actorOptions}
              filters={filters}
              onFiltersChange={onFiltersChange}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8"
              disabled={fetching}
              onClick={onRefresh}
            >
              <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
              <span className="hidden sm:inline">
                {t("workspaceActivity.refresh")}
              </span>
            </Button>
          </div>
        </div>
      </header>

      <div className="hidden flex-col gap-2 md:flex">
        <div className="flex items-center gap-2">
          <ActivityFilterControls
            actorOptions={actorOptions}
            enableTypeShortcut
            filters={filters}
            onFiltersChange={onFiltersChange}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="ml-auto h-8 px-3 text-xs"
            disabled={fetching}
            onClick={onRefresh}
          >
            <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
            {t("workspaceActivity.refresh")}
          </Button>
        </div>
        {activeChips.length > 0 ? (
          <ActiveFilterChips
            chips={activeChips}
            onRemove={(chip) =>
              onFiltersChange(removeWorkspaceActivityFilterChip(filters, chip))
            }
            onClear={() => onFiltersChange(EMPTY_WORKSPACE_ACTIVITY_FILTERS)}
          />
        ) : null}
      </div>

      {activeChips.length > 0 ? (
        <div className="px-1 md:hidden">
          <ActiveFilterChips
            chips={activeChips}
            onRemove={(chip) =>
              onFiltersChange(removeWorkspaceActivityFilterChip(filters, chip))
            }
            onClear={() => onFiltersChange(EMPTY_WORKSPACE_ACTIVITY_FILTERS)}
          />
        </div>
      ) : null}

      {errorMessage ? (
        <AlertMessage title={t("workspaceActivity.error.title")}>
          <div className="flex flex-col gap-2">
            <span>{errorMessage}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-fit"
              onClick={onRefresh}
            >
              {t("workspaceActivity.error.retry")}
            </Button>
          </div>
        </AlertMessage>
      ) : null}

      {invalidDateRange ? (
        <AlertMessage title={t("workspaceActivity.filters.dateRange.invalid")}>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2 w-fit"
            onClick={() =>
              onFiltersChange({ ...filters, sinceDate: "", untilDate: "" })
            }
          >
            {t("workspaceActivity.filters.dateRange.reset")}
          </Button>
        </AlertMessage>
      ) : null}

      {fetching && !hasRows ? <ActivityTimelineSkeleton /> : null}

      {!invalidDateRange && !fetching && !errorMessage && !hasRows ? (
        <ActivityEmptyState
          isFiltered={isFiltered}
          onClear={() => onFiltersChange(EMPTY_WORKSPACE_ACTIVITY_FILTERS)}
        />
      ) : null}

      {groups.length > 0 ? (
        <ActivityTimeline
          groups={groups}
          workspaceSlug={workspaceSlug}
          actorOptionsById={actorOptionsById}
          formatContext={formatContext}
        />
      ) : null}

      {hasNextPage ? (
        <div className="flex justify-center pb-8">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loadingMore}
            onClick={onLoadMore}
          >
            {loadingMore
              ? t("common.loading")
              : t("workspaceActivity.loadMore")}
          </Button>
        </div>
      ) : null}
    </div>
  );
};
