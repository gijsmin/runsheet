// Safe wrappers around `localStorage` for dashboard UX state.
//
// Do not store tokens, hashes, passwords, signed URLs, permission sets, or any
// other sensitive value here. The last-used workspace slug is a UX convenience
// and the only sanctioned value in this module.

/** localStorage key for the most recently visited workspace slug. */
const LAST_WORKSPACE_SLUG_KEY = "runsheet.lastWorkspaceSlug";

const safeStorage = <T>(fn: () => T, fallback: T): T => {
  if (typeof window === "undefined") return fallback;
  try {
    return fn();
  } catch {
    // ignore quota / private-mode / cross-origin errors
    return fallback;
  }
};

/** Reads the last-used workspace slug; SSR-safe, swallows quota errors. */
export const readLastWorkspaceSlug = (): string | null =>
  safeStorage(() => window.localStorage.getItem(LAST_WORKSPACE_SLUG_KEY), null);

/** Writes the last-used active workspace slug; SSR-safe, swallows quota errors. */
export const writeLastWorkspaceSlug = (
  slug: string,
  opts: { deactivatedAt?: string | null | undefined } = {},
): void => {
  if (opts.deactivatedAt) return;
  safeStorage(() => {
    window.localStorage.setItem(LAST_WORKSPACE_SLUG_KEY, slug);
  }, undefined);
};

/** Clears the last-used workspace slug; SSR-safe, swallows storage errors. */
export const clearLastWorkspaceSlug = (): void => {
  safeStorage(() => {
    window.localStorage.removeItem(LAST_WORKSPACE_SLUG_KEY);
  }, undefined);
};
