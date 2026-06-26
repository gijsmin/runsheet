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
 * Scrubs the access key from the URL by replacing the current history entry with
 * a key-free path (e.g. `/b`). Uses raw `history.replaceState` (not router
 * navigation) so the current route stays mounted while the visible path becomes
 * key-free. Idempotent (safe under React StrictMode's double-invoked effects).
 * Touches history only — never storage.
 */
export const scrubAccessKeyFromUrl = (
  scrubbedPath: string,
  history: History = window.history,
): void => {
  history.replaceState(history.state, "", scrubbedPath);
};
