type ScheduleDebouncedSearchChangeArgs<TSearch extends { search: string }> = {
  search: TSearch;
  value: string;
  onSearchChange: (search: TSearch) => void;
  delayMs?: number | undefined;
};

const DEFAULT_SEARCH_DEBOUNCE_MS = 180;

/** Schedules a route-search text update and returns a cleanup callback. */
export const scheduleDebouncedSearchChange = <
  TSearch extends { search: string },
>({
  search,
  value,
  onSearchChange,
  delayMs = DEFAULT_SEARCH_DEBOUNCE_MS,
}: ScheduleDebouncedSearchChangeArgs<TSearch>): (() => void) | undefined => {
  if (value === search.search) return undefined;

  const timeout = setTimeout(() => {
    onSearchChange({ ...search, search: value });
  }, delayMs);

  return () => clearTimeout(timeout);
};
