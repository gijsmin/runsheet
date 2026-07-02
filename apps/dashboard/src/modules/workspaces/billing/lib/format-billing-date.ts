type Options = {
  compact?: boolean;
};

/**
 * Formats a backend ISO date string in the billing-design house format.
 * Returns null when the input is missing or unparseable so the caller can
 * decide whether to omit the row entirely.
 */
export const formatBillingDate = (
  isoDate: string | null | undefined,
  options: Options = {},
): string | null => {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: options.compact ? "short" : "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
};
