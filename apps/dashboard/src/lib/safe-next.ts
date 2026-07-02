import { readStringParam } from "@/lib/search-param-readers";

/**
 * Returns `input` only when it is a safe same-origin path; otherwise `null`.
 * Used to gate `?next=` redirects so an attacker cannot push the user to an
 * external origin or a `javascript:` URL.
 *
 * Accepts: `/foo`, `/foo?bar=baz`, `/invitations/abc`.
 * Rejects: protocol-relative (`//evil.com`), schemes (`https:`, `javascript:`),
 * non-absolute paths, encoded `//`/`/\` prefixes, raw or decoded colons,
 * leading/trailing whitespace, undefined/null/empty.
 */
export const safeNextPath = (
  input: string | undefined | null,
): string | null => {
  if (typeof input !== "string") return null;
  if (input === "") return null;
  if (input !== input.trim()) return null;
  if (!input.startsWith("/")) return null;
  if (input.startsWith("//") || input.startsWith("/\\")) return null;
  if (input.includes(":")) return null;

  let decoded: string;
  try {
    decoded = decodeURIComponent(input);
  } catch {
    return null;
  }

  if (decoded.includes(":")) return null;
  if (decoded.startsWith("//") || decoded.startsWith("/\\")) return null;

  return input;
};

/** Reads a `?next=` value from untyped route search params. */
export const readSafeNextParam = (
  search: Record<string, unknown>,
): string | undefined =>
  safeNextPath(readStringParam(search.next)) ?? undefined;

/** Auth form paths; also used by auth-route-guards to detect auth forms. */
export const AUTH_ROUTE_PATHS: ReadonlySet<string> = new Set([
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
]);

/**
 * Picks a safe post-authentication destination. Falls back to `/` when `next`
 * is null or points at an auth route, preventing post-login redirect loops.
 */
export const pickPostAuthDestination = (next: string | null): string => {
  if (next === null) return "/";
  const path = next.split("?")[0] ?? next;
  if (AUTH_ROUTE_PATHS.has(path)) return "/";
  return next;
};
