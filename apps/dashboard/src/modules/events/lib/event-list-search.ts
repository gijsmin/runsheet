const EVENT_LIST_VIEWS = [
  "all",
  "draft",
  "upcoming",
  "active",
  "past",
  "archived",
] as const;
const EVENT_LIST_SORTS = ["date", "updated"] as const;
const EVENT_LIST_DIRECTIONS = ["asc", "desc"] as const;
const EVENT_LIST_SEARCH_MAX_LENGTH = 120;

export const EVENT_LIST_PAGE_SIZE = 25;
const EVENT_LIST_SEARCH_DEBOUNCE_MS = 300;

export type EventListView = (typeof EVENT_LIST_VIEWS)[number];
export type EventListSort = (typeof EVENT_LIST_SORTS)[number];
type EventListDirection = (typeof EVENT_LIST_DIRECTIONS)[number];

export type EventListSearch = {
  view: EventListView;
  search?: string | undefined;
  sort: EventListSort;
  dir: EventListDirection;
};

export const DEFAULT_EVENT_LIST_SEARCH: EventListSearch = {
  view: "all",
  sort: "date",
  dir: "desc",
};

type EventsFilterVariable = {
  status?: "DRAFT" | "ACTIVE" | "ARCHIVED";
  scheduleState?: "UPCOMING" | "CURRENT" | "PAST";
  search?: string;
};

type EventsSortVariable = {
  field: "DATE" | "UPDATED";
  direction: "ASC" | "DESC";
};

export type EventsVariables = {
  workspaceSlug: string;
  first: number;
  after?: string;
  filter?: EventsFilterVariable;
  sort: EventsSortVariable;
};

type EventsPaginationArgs = {
  first?: number | undefined;
  after?: string | null | undefined;
};

type ScheduleDebouncedEventListSearchChangeArgs = {
  search: EventListSearch;
  value: string;
  onSearchChange: (search: EventListSearch) => void;
  delayMs?: number | undefined;
};

/** Normalizes Events route search params to a stable, typed shape. */
export const parseEventListSearch = (
  search: Record<string, unknown>,
): EventListSearch => {
  const parsed: EventListSearch = { ...DEFAULT_EVENT_LIST_SEARCH };
  parsed.view = readEnum(search.view, EVENT_LIST_VIEWS) ?? parsed.view;
  parsed.sort = readEnum(search.sort, EVENT_LIST_SORTS) ?? parsed.sort;
  parsed.dir = readEnum(search.dir, EVENT_LIST_DIRECTIONS) ?? parsed.dir;
  const text = readSearchText(search.search);
  if (text) parsed.search = text;
  return parsed;
};

/** Builds the GraphQL variables for the current Events route search state. */
export const buildEventsVariables = (
  workspaceSlug: string,
  search: EventListSearch,
  pagination: EventsPaginationArgs = {},
): EventsVariables => {
  const filter = buildEventsFilter(search);
  const first = pagination.first ?? EVENT_LIST_PAGE_SIZE;
  return {
    workspaceSlug,
    first,
    ...(pagination.after ? { after: pagination.after } : {}),
    ...(filter ? { filter } : {}),
    sort: {
      field: search.sort === "updated" ? "UPDATED" : "DATE",
      direction: search.dir === "asc" ? "ASC" : "DESC",
    },
  };
};

/** Returns true when the current Events view is narrowed by search or status. */
export const hasActiveEventListFilters = (search: EventListSearch): boolean =>
  search.view !== "all" || Boolean(search.search);

/** Schedules a debounced Events search update and returns a cleanup callback. */
export const scheduleDebouncedEventListSearchChange = ({
  search,
  value,
  onSearchChange,
  delayMs = EVENT_LIST_SEARCH_DEBOUNCE_MS,
}: ScheduleDebouncedEventListSearchChangeArgs): (() => void) | undefined => {
  const nextSearch = withEventListSearchText(search, value);
  if ((nextSearch.search ?? "") === (search.search ?? "")) return undefined;

  const timeout = setTimeout(() => {
    onSearchChange(nextSearch);
  }, delayMs);

  return () => clearTimeout(timeout);
};

/** Returns Events search state with normalized search text applied or omitted. */
const withEventListSearchText = (
  search: EventListSearch,
  value: string,
): EventListSearch => {
  const nextSearch: EventListSearch = {
    view: search.view,
    sort: search.sort,
    dir: search.dir,
  };
  const text = readSearchText(value);
  if (text) nextSearch.search = text;
  return nextSearch;
};

const buildEventsFilter = (
  search: EventListSearch,
): EventsFilterVariable | undefined => {
  const filter: EventsFilterVariable = {};
  switch (search.view) {
    case "draft":
      filter.status = "DRAFT";
      break;
    case "upcoming":
      filter.scheduleState = "UPCOMING";
      break;
    case "active":
      filter.scheduleState = "CURRENT";
      break;
    case "past":
      filter.scheduleState = "PAST";
      break;
    case "archived":
      filter.status = "ARCHIVED";
      break;
    case "all":
      break;
  }
  if (search.search) filter.search = search.search;
  return Object.keys(filter).length > 0 ? filter : undefined;
};

const readEnum = <TValue extends string>(
  value: unknown,
  options: readonly TValue[],
): TValue | undefined =>
  typeof value === "string" && options.includes(value as TValue)
    ? (value as TValue)
    : undefined;

const readSearchText = (value: unknown): string | undefined => {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim().slice(0, EVENT_LIST_SEARCH_MAX_LENGTH);
  return trimmed.length > 0 ? trimmed : undefined;
};
