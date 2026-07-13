import Constants from "expo-constants";

const stripTrailingSlashes = (url: string) => url.replace(/\/+$/, "");

/**
 * In development a physical device cannot reach the API via `localhost`.
 * Metro exposes its own host through `hostUri`; the API dev server listens on
 * the same machine on port 3000, so derive the origin from there.
 */
const deriveDevApiUrl = (): string => {
  const hostUri = Constants.expoConfig?.hostUri;
  const host = hostUri?.split(":")[0];
  return host ? `http://${host}:3000` : "http://localhost:3000";
};

const resolveApiUrl = (): string => {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured) return stripTrailingSlashes(configured);
  if (__DEV__) return deriveDevApiUrl();
  throw new Error("EXPO_PUBLIC_API_URL is not configured");
};

const apiUrl = resolveApiUrl();

const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN?.trim() || null;
const configuredTraceRate = Number(
  process.env.EXPO_PUBLIC_SENTRY_TRACES_SAMPLE_RATE ?? "0.1",
);
const sentryTracesSampleRate =
  Number.isFinite(configuredTraceRate) &&
  configuredTraceRate >= 0 &&
  configuredTraceRate <= 1
    ? configuredTraceRate
    : 0.1;

export const env = {
  apiUrl,
  graphqlUrl: `${apiUrl}/graphql`,
  mobileLoginUrl: `${apiUrl}/auth/mobile/login`,
  mobileRefreshUrl: `${apiUrl}/auth/mobile/refresh`,
  mobileLogoutUrl: `${apiUrl}/auth/mobile/logout`,
  sentryDsn,
  sentryTracesSampleRate,
} as const;
