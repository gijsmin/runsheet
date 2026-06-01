/**
 * Vendor-neutral analytics + UTM helpers. No analytics SDK is loaded — interactive
 * elements carry stable `data-event` attributes (see EVENTS) so a tag manager or SDK
 * can be wired in later without code changes. The early-access form also captures UTM
 * params for the future submission payload.
 */

/** Stable data-event names emitted by interactive marketing controls. */
export const EVENTS = {
  earlyAccessClick: "early_access_click",
  earlyAccessSubmit: "early_access_submit",
  languageSwitch: "language_switch",
} as const;

const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
] as const;

export type UtmParams = Partial<Record<(typeof UTM_KEYS)[number], string>>;

/** Extract UTM params from a query string (defaults to the current URL). SSR-safe. */
export function getUtmParams(search?: string): UtmParams {
  const query =
    search ?? (typeof window === "undefined" ? "" : window.location.search);
  if (!query) return {};
  const params = new URLSearchParams(query);
  const utm: UtmParams = {};
  for (const key of UTM_KEYS) {
    const value = params.get(key);
    if (value) utm[key] = value;
  }
  return utm;
}

/**
 * Append the current query string (UTMs etc.) to a path/hash target so campaign params
 * survive a cross-page jump. SSR-safe: returns `href` unchanged on the server, then the
 * client enhances it after hydration.
 */
export function withCurrentSearch(href: string): string {
  if (typeof window === "undefined") return href;
  const { search } = window.location;
  if (!search) return href;
  const [base, hash] = href.split("#");
  return hash ? `${base}${search}#${hash}` : `${base}${search}`;
}
