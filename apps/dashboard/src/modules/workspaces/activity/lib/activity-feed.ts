import {
  WORKSPACE_ACTIVITY_DATE_PRESETS,
  type WorkspaceActivityDatePresetId,
} from "@/modules/workspaces/activity/lib/activity-filter-options";
import type {
  WorkspaceActivityFilterChip,
  WorkspaceActivityViewState,
} from "@/modules/workspaces/activity/lib/activity-model";
import {
  DEFAULT_WORKSPACE_ACTIVITY_SEARCH,
  type WorkspaceActivityFilters,
} from "@/modules/workspaces/activity/lib/activity-search";
import { activityTypeLabel } from "@/modules/workspaces/activity/lib/activity-type-display";

export type { WorkspaceActivityDatePresetId } from "@/modules/workspaces/activity/lib/activity-filter-options";
export {
  ACTIVITY_TYPE_FILTERS,
  WORKSPACE_ACTIVITY_DATE_PRESETS,
} from "@/modules/workspaces/activity/lib/activity-filter-options";
export { formatActivityRow } from "@/modules/workspaces/activity/lib/activity-format";
export { groupActivityByPeriod } from "@/modules/workspaces/activity/lib/activity-grouping";
export type {
  ActivityDetailItem,
  ActivityFormatContext,
  ActivityPeriodLabel,
  ActivityRowForDisplay,
  ActivityTypeIcon,
  WorkspaceActivityFilterChip,
  WorkspaceActivityViewState,
} from "@/modules/workspaces/activity/lib/activity-model";
export type { WorkspaceActivityFilters } from "@/modules/workspaces/activity/lib/activity-search";
export { buildWorkspaceActivityVariables } from "@/modules/workspaces/activity/lib/activity-search";
export {
  activityTypeIcon,
  activityTypeLabel,
} from "@/modules/workspaces/activity/lib/activity-type-display";

export const EMPTY_WORKSPACE_ACTIVITY_FILTERS =
  DEFAULT_WORKSPACE_ACTIVITY_SEARCH;

export const appendActivityPageRows = <TRow extends { id: string }>(
  current: readonly TRow[],
  incoming: readonly TRow[],
): TRow[] => {
  const seen = new Set(current.map((row) => row.id));
  return [...current, ...incoming.filter((row) => !seen.has(row.id))];
};

export const getWorkspaceActivityActiveFilterChips = (
  filters: WorkspaceActivityFilters,
  options: {
    actors?: readonly { id: string; label: string }[];
  } = {},
): WorkspaceActivityFilterChip[] => {
  const actorLabels = new Map(
    (options.actors ?? []).map((actor) => [actor.id, actor.label]),
  );
  return [
    ...filters.types.map((type) => ({
      id: `type:${type}`,
      kind: "type" as const,
      value: type,
      label: `Type: ${activityTypeLabel(type)}`,
    })),
    ...filters.actorUserIds.map((id) => ({
      id: `actor:${id}`,
      kind: "actor" as const,
      value: id,
      label: `Actor: ${actorLabels.get(id) ?? id}`,
    })),
    ...(filters.sinceDate
      ? [
          {
            id: "since",
            kind: "since" as const,
            value: filters.sinceDate,
            label: `Since: ${filters.sinceDate}`,
          },
        ]
      : []),
    ...(filters.untilDate
      ? [
          {
            id: "until",
            kind: "until" as const,
            value: filters.untilDate,
            label: `Until: ${filters.untilDate}`,
          },
        ]
      : []),
    ...(filters.includeEventScoped
      ? [
          {
            id: "events",
            kind: "events" as const,
            value: "1",
            label: "Events: Included",
          },
        ]
      : []),
  ];
};

export const removeWorkspaceActivityFilterChip = (
  filters: WorkspaceActivityFilters,
  chip: WorkspaceActivityFilterChip,
): WorkspaceActivityFilters => {
  switch (chip.kind) {
    case "actor":
      return {
        ...filters,
        actorUserIds: filters.actorUserIds.filter((id) => id !== chip.value),
      };
    case "type":
      return {
        ...filters,
        types: filters.types.filter((type) => type !== chip.value),
      };
    case "since":
      return { ...filters, sinceDate: "" };
    case "until":
      return { ...filters, untilDate: "" };
    case "events":
      return { ...filters, includeEventScoped: false };
  }
};

export const workspaceActivityDateRangeLabel = (
  filters: Pick<WorkspaceActivityFilters, "sinceDate" | "untilDate">,
  now = new Date(),
): string => {
  if (!filters.sinceDate && !filters.untilDate) return "Date range";
  for (const preset of WORKSPACE_ACTIVITY_DATE_PRESETS) {
    const range = getDatePresetRange(preset.id, now);
    if (
      range.sinceDate === filters.sinceDate &&
      range.untilDate === filters.untilDate
    ) {
      return preset.label;
    }
  }
  return "Custom";
};

export const applyWorkspaceActivityDatePreset = (
  presetId: WorkspaceActivityDatePresetId,
  now = new Date(),
): Pick<WorkspaceActivityFilters, "sinceDate" | "untilDate"> =>
  getDatePresetRange(presetId, now);

export const getWorkspaceActivityViewState = (args: {
  filters: WorkspaceActivityFilters;
  rows?: readonly unknown[];
  fetching?: boolean;
  error?: unknown;
  mobileFiltersOpen?: boolean;
}): {
  state: WorkspaceActivityViewState;
  activeChipsVisible: boolean;
} => {
  const hasFilters = hasActiveWorkspaceActivityFilters(args.filters);
  const rowCount = args.rows?.length ?? 0;
  const state: WorkspaceActivityViewState = args.error
    ? "error"
    : args.fetching && rowCount === 0
      ? "loading"
      : rowCount === 0 && hasFilters
        ? "empty-filtered"
        : rowCount === 0
          ? "empty"
          : "loaded";
  return {
    state,
    activeChipsVisible: hasFilters,
  };
};

export const hasActiveWorkspaceActivityFilters = (
  filters: WorkspaceActivityFilters,
): boolean =>
  filters.actorUserIds.length > 0 ||
  filters.types.length > 0 ||
  filters.sinceDate.length > 0 ||
  filters.untilDate.length > 0 ||
  filters.includeEventScoped;

const getDatePresetRange = (
  presetId: WorkspaceActivityDatePresetId,
  now: Date,
): Pick<WorkspaceActivityFilters, "sinceDate" | "untilDate"> => {
  const today = startOfDay(now);
  const untilDate = toDateInputValue(today);
  const since = new Date(today);
  switch (presetId) {
    case "today":
      break;
    case "yesterday":
      since.setDate(since.getDate() - 1);
      return {
        sinceDate: toDateInputValue(since),
        untilDate: toDateInputValue(since),
      };
    case "last7":
      since.setDate(since.getDate() - 7);
      break;
    case "last30":
      since.setDate(since.getDate() - 30);
      break;
    case "last90":
      since.setDate(since.getDate() - 90);
      break;
  }
  return {
    sinceDate: toDateInputValue(since),
    untilDate,
  };
};

const toDateInputValue = (date: Date): string => {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());
