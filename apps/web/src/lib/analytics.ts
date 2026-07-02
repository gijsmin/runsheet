/**
 * Vendor-neutral analytics helpers. No analytics SDK is loaded — interactive elements
 * carry stable `data-event` attributes (see EVENTS) so a tag manager or SDK can be
 * wired in later without code changes.
 */

/** Stable data-event names emitted by interactive marketing controls. */
export const EVENTS = {
  earlyAccessClick: "early_access_click",
  earlyAccessSubmit: "early_access_submit",
  languageSwitch: "language_switch",
} as const;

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
