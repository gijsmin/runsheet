/** Liveness/readiness paths excluded from tracing and Sentry breadcrumbs. */
export const HEALTHCHECK_PATHS = new Set(["/health", "/ready", "/readiness"]);

/** True when `url`'s path (query stripped) is a healthcheck endpoint. */
export const isHealthcheckPath = (url: string | undefined): boolean => {
  if (!url) return false;
  const path = url.split("?")[0] ?? url;
  return HEALTHCHECK_PATHS.has(path);
};
