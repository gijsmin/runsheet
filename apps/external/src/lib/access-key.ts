/**
 * Generic access-key handling for the external app's personal-link surfaces
 * (`/b` now; reserved `/a` `/f` `/o` later). The access key is captured into
 * memory and scrubbed from the visible URL before the first network response, so
 * it can't leak via the address bar, browser history, or a referer. It is NEVER
 * written to `localStorage`/`sessionStorage`.
 */

/**
 * Captures the access key into app memory (the capture-once seam). Pure: returns
 * the key unchanged and touches no storage — a single named place for "the raw
 * key enters memory here".
 */
export const captureAccessKey = (accessKey: string): string => accessKey;

/**
 * Native (unpatched) `History.prototype.replaceState`, bound to `window.history`.
 *
 * TanStack Router patches the `window.history` **instance** `replaceState` /
 * `pushState` to observe navigations, so scrubbing via the instance method makes
 * the router re-route to the (route-less) scrubbed path and unmount the page. The
 * prototype method bypasses that patch — it updates only the address bar / current
 * history entry, leaving the router mounted on its in-memory route. This is what
 * the clean-URL design intends: the visible path becomes key-free while the page
 * keeps rendering from the captured key.
 */
const nativeReplaceUrl = (state: unknown, url: string): void => {
  History.prototype.replaceState.call(window.history, state, "", url);
};

/**
 * Scrubs the access key from the URL by replacing the current history entry with
 * a key-free path (e.g. `/b`), preserving the existing history state. The page
 * stays mounted on its in-memory key (see {@link nativeReplaceUrl}). Idempotent
 * (safe under React StrictMode's double-invoked effects). Touches history only —
 * never storage. `replaceUrl` is injectable for node tests.
 */
export const scrubAccessKeyFromUrl = (
  scrubbedPath: string,
  replaceUrl: (state: unknown, url: string) => void = nativeReplaceUrl,
): void => {
  const state = typeof window === "undefined" ? null : window.history.state;
  replaceUrl(state, scrubbedPath);
};
