/** Parses a strict http(s) origin (no path/query/hash); returns null if invalid. */
export const parseOrigin = (value: string): URL | null => {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.pathname !== "/" || url.search || url.hash) return null;
  return url;
};

/** True for loopback hostnames (localhost / 127.0.0.1 / ::1). */
export const isLoopbackHostname = (hostname: string): boolean =>
  hostname === "localhost" ||
  hostname === "0.0.0.0" ||
  hostname === "127.0.0.1" ||
  hostname === "::1" ||
  hostname === "[::1]";
