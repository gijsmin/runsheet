import type { ReactNativeOptions } from "@sentry/react-native";
import * as Sentry from "@sentry/react-native";
import { env } from "@/lib/env";
import { scrubBreadcrumb, scrubEvent } from "./sanitization";

const sentrySanitizers = {
  beforeBreadcrumb: scrubBreadcrumb as NonNullable<
    ReactNativeOptions["beforeBreadcrumb"]
  >,
  beforeSend: scrubEvent as NonNullable<ReactNativeOptions["beforeSend"]>,
  beforeSendTransaction: scrubEvent as NonNullable<
    ReactNativeOptions["beforeSendTransaction"]
  >,
};

let initialized = false;

/** Initializes privacy-scrubbed mobile telemetry when a public DSN is configured. */
export const initSentry = (): void => {
  if (initialized) return;
  initialized = true;
  Sentry.init({
    dsn: env.sentryDsn ?? undefined,
    enabled: env.sentryDsn !== null,
    sendDefaultPii: false,
    attachScreenshot: false,
    attachViewHierarchy: false,
    enableCaptureFailedRequests: false,
    enableUserInteractionTracing: false,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    tracesSampleRate: env.sentryTracesSampleRate,
    tracePropagationTargets: [env.apiUrl],
    ...sentrySanitizers,
  });
};

export const wrapRoot = Sentry.wrap;
