/**
 * Workspace slugs that conflict with reserved top-level URL segments in the
 * dashboard. The list is the single source of truth — the API resolver and the
 * dashboard's form validation both import from here.
 *
 * Decisions:
 * - Comparison is case-insensitive against a trimmed, lowercased value.
 * - The list lives in `@runsheet/validation` (portable) so the dashboard's
 *   `react-hook-form` + Zod validators can mirror the server rule without the
 *   client importing `apps/api/*`.
 */
export const RESERVED_WORKSPACE_SLUGS: readonly string[] = [
  // Top-level dashboard auth + onboarding URLs.
  "login",
  "register",
  "forgot-password",
  "reset-password",
  "invite",
  "workspaces",
  // Reserved infrastructure / future-proofing top segments.
  "api",
  "auth",
  "health",
  "readiness",
  "assets",
  "static",
  // Historical names. Kept reserved so a workspace owner cannot claim a slug
  // that previously routed somewhere; prevents future re-introductions from
  // colliding with an existing workspace.
  "sign-in",
  "sign-up",
  "invitations",
] as const;

const RESERVED_SET = new Set(RESERVED_WORKSPACE_SLUGS);

/** Returns true when the candidate slug collides with a reserved top-level URL segment. */
export const isReservedWorkspaceSlug = (value: string): boolean => {
  return RESERVED_SET.has(value.trim().toLowerCase());
};

/** Event slugs reserved to avoid routing ambiguity; minimal — only `new` (the `/:workspaceSlug/events/new` create route). */
export const RESERVED_EVENT_SLUGS: readonly string[] = ["new"] as const;

const RESERVED_EVENT_SET = new Set(RESERVED_EVENT_SLUGS);

/** Returns true when the candidate slug collides with a reserved event URL segment. */
export const isReservedEventSlug = (value: string): boolean => {
  return RESERVED_EVENT_SET.has(value.trim().toLowerCase());
};
