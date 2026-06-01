const FALLBACK_TIMEZONES = [
  "UTC",
  "Europe/Amsterdam",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Paris",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Asia/Tokyo",
  "Asia/Singapore",
  "Australia/Sydney",
];

type IntlWithSupportedValues = typeof Intl & {
  supportedValuesOf?: (key: "timeZone") => string[];
};

/**
 * Returns the full IANA timezone list from `Intl.supportedValuesOf("timeZone")`
 * when available; otherwise a small curated fallback. Memoized at module
 * load — the list does not change at runtime.
 */
let memo: readonly string[] | null = null;

export const getTimezoneOptions = (): readonly string[] => {
  if (memo) return memo;
  const supportedValuesOf = (Intl as IntlWithSupportedValues).supportedValuesOf;
  if (typeof supportedValuesOf !== "function") {
    memo = FALLBACK_TIMEZONES;
    return memo;
  }
  try {
    memo = supportedValuesOf("timeZone");
  } catch {
    memo = FALLBACK_TIMEZONES;
  }
  return memo;
};

/** Set form for O(1) validation. */
let memoSet: ReadonlySet<string> | null = null;

export const getTimezoneOptionSet = (): ReadonlySet<string> => {
  if (memoSet) return memoSet;
  memoSet = new Set(getTimezoneOptions());
  return memoSet;
};
