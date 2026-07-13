const SAFE_BREADCRUMB_DATA = new Set([
  "category",
  "count",
  "duration",
  "operation",
  "phase",
  "platform",
  "version",
]);

const scrubText = (value: string): string =>
  value
    .replace(/([a-z][a-z0-9+.-]*:\/\/[^\s?#]+)\?[^\s#]*/giu, "$1?[Filtered]")
    .replace(/([?&](?:token|code|key|email)=)[^&#\s]*/giu, "$1[Filtered]")
    .replace(/bearer\s+[^\s]+/giu, "Bearer [Filtered]");

type SanitizedBreadcrumb = {
  category?: string;
  data?: Record<string, unknown>;
  level?: string;
  message?: string;
  timestamp?: number;
  type?: string;
};

export const scrubBreadcrumb = (
  breadcrumb: SanitizedBreadcrumb,
): SanitizedBreadcrumb => ({
  ...(breadcrumb.category ? { category: breadcrumb.category } : {}),
  ...(breadcrumb.level ? { level: breadcrumb.level } : {}),
  ...(breadcrumb.message ? { message: scrubText(breadcrumb.message) } : {}),
  ...(breadcrumb.timestamp ? { timestamp: breadcrumb.timestamp } : {}),
  ...(breadcrumb.type ? { type: breadcrumb.type } : {}),
  ...(breadcrumb.data
    ? {
        data: Object.fromEntries(
          Object.entries(breadcrumb.data)
            .filter(([key]) => SAFE_BREADCRUMB_DATA.has(key))
            .map(([key, value]) => [
              key,
              typeof value === "string" ? scrubText(value) : value,
            ]),
        ),
      }
    : {}),
});

type SanitizedEvent = {
  breadcrumbs?: SanitizedBreadcrumb[];
  exception?: { values?: Array<{ value?: string }> };
  extra?: unknown;
  message?: string;
  request?: unknown;
  tags?: unknown;
  transaction?: string;
  user?: unknown;
};

export const scrubEvent = <T extends SanitizedEvent>(event: T): T => {
  delete event.user;
  delete event.request;
  delete event.extra;
  delete event.tags;
  if (event.message) event.message = scrubText(event.message);
  if (event.transaction) event.transaction = scrubText(event.transaction);
  if (event.breadcrumbs) {
    event.breadcrumbs = event.breadcrumbs.map(scrubBreadcrumb);
  }
  for (const value of event.exception?.values ?? []) {
    if (value.value) value.value = scrubText(value.value);
  }
  return event;
};
