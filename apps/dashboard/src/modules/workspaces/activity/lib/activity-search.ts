import { ACTIVITY_TYPE_FILTERS } from "@/modules/workspaces/activity/lib/activity-filter-options";

export type WorkspaceActivityFilters = {
  actorUserIds: string[];
  types: string[];
  sinceDate: string;
  untilDate: string;
  includeEventScoped: boolean;
};

export type WorkspaceActivityRouteSearch = {
  types?: string | undefined;
  actors?: string | undefined;
  since?: string | undefined;
  until?: string | undefined;
  events?: "1" | undefined;
};

export const DEFAULT_WORKSPACE_ACTIVITY_SEARCH: WorkspaceActivityFilters = {
  actorUserIds: [],
  types: [],
  sinceDate: "",
  untilDate: "",
  includeEventScoped: false,
};

const ACTIVITY_TYPE_FILTER_IDS = new Set(
  ACTIVITY_TYPE_FILTERS.map((option) => option.id),
);

export const parseWorkspaceActivitySearch = (
  search: Record<string, unknown>,
): WorkspaceActivityFilters => ({
  actorUserIds: parseCsv(search.actors),
  types: parseCsv(search.types).filter((type) =>
    ACTIVITY_TYPE_FILTER_IDS.has(type),
  ),
  sinceDate: parseDateParam(search.since),
  untilDate: parseDateParam(search.until),
  includeEventScoped: search.events === "1",
});

export const serializeWorkspaceActivitySearch = (
  filters: WorkspaceActivityFilters,
): WorkspaceActivityRouteSearch => {
  const search: WorkspaceActivityRouteSearch = {};
  if (filters.types.length > 0) search.types = filters.types.join(",");
  if (filters.actorUserIds.length > 0) {
    search.actors = filters.actorUserIds.join(",");
  }
  if (filters.sinceDate) search.since = filters.sinceDate;
  if (filters.untilDate) search.until = filters.untilDate;
  if (filters.includeEventScoped) search.events = "1";
  return search;
};

export const normalizeWorkspaceActivityRouteSearch = (
  search: Record<string, unknown>,
): WorkspaceActivityRouteSearch =>
  serializeWorkspaceActivitySearch(parseWorkspaceActivitySearch(search));

export const hasInvalidWorkspaceActivityDateRange = (
  filters: Pick<WorkspaceActivityFilters, "sinceDate" | "untilDate">,
): boolean => {
  if (!filters.sinceDate || !filters.untilDate) return false;
  if (!isDateParam(filters.sinceDate) || !isDateParam(filters.untilDate)) {
    return true;
  }
  return filters.sinceDate > filters.untilDate;
};

export const buildWorkspaceActivityVariables = (args: {
  workspaceId: string;
  first: number;
  after?: string | null | undefined;
  filters: WorkspaceActivityFilters;
}) => {
  const filter = buildWorkspaceActivityFilterInput(args.filters);
  return {
    workspaceId: args.workspaceId,
    first: args.first,
    after: args.after ?? null,
    filter,
  };
};

const buildWorkspaceActivityFilterInput = (
  filters: WorkspaceActivityFilters,
): {
  actorUserIds?: string[];
  types?: string[];
  since?: string;
  until?: string;
  includeEventScoped?: boolean;
} | null => {
  const filter: {
    actorUserIds?: string[];
    types?: string[];
    since?: string;
    until?: string;
    includeEventScoped?: boolean;
  } = {};
  if (filters.includeEventScoped) filter.includeEventScoped = true;
  if (filters.actorUserIds.length > 0) {
    filter.actorUserIds = [...filters.actorUserIds];
  }
  const selectedTypes = expandTypeFilters(filters.types);
  if (selectedTypes.length > 0) filter.types = selectedTypes;
  if (filters.sinceDate) filter.since = dateInputToUtcStart(filters.sinceDate);
  if (filters.untilDate)
    filter.until = dateInputToExclusiveUtcEnd(filters.untilDate);
  return Object.keys(filter).length > 0 ? filter : null;
};

const expandTypeFilters = (values: readonly string[]): string[] => [
  ...new Set(
    values.flatMap(
      (value) =>
        ACTIVITY_TYPE_FILTERS.find((option) => option.id === value)?.types ?? [
          value,
        ],
    ),
  ),
];

const parseCsv = (value: unknown): string[] => {
  if (typeof value !== "string") return [];
  const seen = new Set<string>();
  const values: string[] = [];
  for (const item of value.split(",")) {
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    values.push(trimmed);
  }
  return values;
};

const parseDateParam = (value: unknown): string => {
  if (typeof value !== "string" || !isDateParam(value)) return "";
  return value;
};

const isDateParam = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [yearText, monthText, dayText] = value.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

const dateInputToUtcStart = (value: string): string =>
  new Date(`${value}T00:00:00.000Z`).toISOString();

const dateInputToExclusiveUtcEnd = (value: string): string => {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString();
};
