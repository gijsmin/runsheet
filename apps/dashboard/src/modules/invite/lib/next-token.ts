/** Reads an invitation token from a safe post-auth `next` path. */
export const readInviteTokenFromNext = (next: string | null): string | null => {
  if (next === null) return null;
  const [pathname] = next.split("?");
  if (!pathname?.startsWith("/invite/")) return null;
  const token = pathname.slice("/invite/".length);
  if (token.length === 0) return null;
  try {
    return decodeURIComponent(token);
  } catch {
    return null;
  }
};
