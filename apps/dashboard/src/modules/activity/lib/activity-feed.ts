import {
  WORKSPACE_ACTIVITY_DATE_PRESETS,
  type WorkspaceActivityDatePresetId,
} from "@/modules/activity/lib/activity-filter-options";
import { startOfDay } from "@/modules/activity/lib/activity-grouping";
import type { WorkspaceActivityFilterChip } from "@/modules/activity/lib/activity-model";
import {
  DEFAULT_WORKSPACE_ACTIVITY_SEARCH,
  type WorkspaceActivityFilters,
} from "@/modules/activity/lib/activity-search";
import { activityTypeLabel } from "@/modules/activity/lib/activity-type-display";

export type { WorkspaceActivityDatePresetId } from "@/modules/activity/lib/activity-filter-options";
export {
  ACTIVITY_TYPE_FILTERS,
  WORKSPACE_ACTIVITY_DATE_PRESETS,
} from "@/modules/activity/lib/activity-filter-options";
export { formatActivityRow } from "@/modules/activity/lib/activity-format";
export { groupActivityByPeriod } from "@/modules/activity/lib/activity-grouping";
export type {
  ActivityDetailItem,
  ActivityFormatContext,
  ActivityPeriodLabel,
  ActivityRowForDisplay,
  WorkspaceActivityFilterChip,
} from "@/modules/activity/lib/activity-model";
export type { WorkspaceActivityFilters } from "@/modules/activity/lib/activity-search";
export { buildWorkspaceActivityVariables } from "@/modules/activity/lib/activity-search";
export {
  activityTypeIcon,
  activityTypeLabel,
} from "@/modules/activity/lib/activity-type-display";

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
    ...filters.types.map((type) =>
      chip(`type:${type}`, "type", type, "Type", activityTypeLabel(type)),
    ),
    ...filters.actorUserIds.map((id) =>
      chip(`actor:${id}`, "actor", id, "Actor", actorLabels.get(id) ?? id),
    ),
    ...(filters.sinceDate
      ? [chip("since", "since", filters.sinceDate, "Since", filters.sinceDate)]
      : []),
    ...(filters.untilDate
      ? [chip("until", "until", filters.untilDate, "Until", filters.untilDate)]
      : []),
    ...(filters.includeEventScoped
      ? [chip("events", "events", "1", "Events", "Included")]
      : []),
  ];
};

const chip = (
  id: string,
  kind: WorkspaceActivityFilterChip["kind"],
  value: string,
  prefix: string,
  valueLabel: string,
): WorkspaceActivityFilterChip => ({
  id,
  kind,
  value,
  prefix,
  valueLabel,
  label: `${prefix}: ${valueLabel}`,
});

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
