export const DEFAULT_API_URL = "http://localhost:3000";

const LOCAL_API_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

type NormalizeDashboardApiUrlOptions = {
  allowLocalhost?: boolean | undefined;
  mode?: string | undefined;
};

export const normalizeDashboardApiUrl = (
  value: string | undefined,
  options: NormalizeDashboardApiUrlOptions = {},
): string => {
  const trimmed = value?.trim();
  if (!trimmed) {
    throw new Error(
      options.mode
        ? `VITE_API_URL must be set for ${options.mode} dashboard builds`
        : "VITE_API_URL must be set",
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("VITE_API_URL must be an absolute URL");
  }

  if (parsed.pathname !== "/" || parsed.search || parsed.hash) {
    throw new Error(
      "VITE_API_URL must be a base origin without path/query/hash",
    );
  }

  if (!options.allowLocalhost && LOCAL_API_HOSTS.has(parsed.hostname)) {
    throw new Error(
      "VITE_API_URL must not point at localhost for dashboard builds",
    );
  }

  return parsed.origin;
};
