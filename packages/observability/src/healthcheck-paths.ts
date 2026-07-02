import { stripUrlQueryAndFragment } from "./url-sanitizer";

const HEALTHCHECK_PATHS = new Set(["/health", "/ready", "/readiness"]);

/** True when `url`'s path (query/fragment stripped) is a healthcheck endpoint. */
export const isHealthcheckPath = (url: string | undefined): boolean => {
  if (!url) return false;
  return HEALTHCHECK_PATHS.has(stripUrlQueryAndFragment(url));
};
