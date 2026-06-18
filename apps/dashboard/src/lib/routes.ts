/**
 * Typed URL helpers for string contexts (redirects, anchor `href`s outside the
 * router, tests). Inside React components, prefer typed TanStack Router `<Link>`
 * and `navigate(...)`. Every dynamic segment is encoded once — callers must pass
 * raw (not pre-encoded) values.
 */

const withNext = (path: string, next?: string | null): string => {
  if (typeof next !== "string" || next === "") return path;
  return `${path}?next=${encodeURIComponent(next)}`;
};

export const routes = {
  /** Sign-in page; appends `?next=` only when a non-empty value is provided. */
  login: (next?: string): string => withNext("/login", next),
  /** Pre-dashboard screen for authenticated users whose email is unverified. */
  verifyEmailRequired: (): string => "/verify-email-required",
  /** Invitation preview/accept page for the given raw token. */
  invite: (token: string): string => `/invite/${encodeURIComponent(token)}`,
  /** Events index for the given raw workspace slug. */
  workspaceEvents: (slug: string): string =>
    `/${encodeURIComponent(slug)}/events`,
  /** Restore surface for a deactivated workspace slug. */
  workspaceClosed: (slug: string): string =>
    `/${encodeURIComponent(slug)}/closed`,
} as const;
