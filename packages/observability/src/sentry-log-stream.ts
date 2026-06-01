import * as Sentry from "@sentry/node";
import type { DestinationStream } from "pino";
import { isPlainRecord } from "./guards";
import { sanitizeForTelemetry } from "./telemetry-sanitizer";

type SentryLogStreamOptions = {
  serviceName: string;
};

type SentryLevel = "fatal" | "error" | "warning" | "info" | "debug";

const SENTRY_MIN_LEVEL = 50;

/** Creates a Pino stream that forwards handled error logs to Sentry. */
export const createSentryLogStream = (
  options: SentryLogStreamOptions,
): DestinationStream => ({
  write(message: string) {
    if (!message.startsWith("{")) return;

    const data = parseLogLine(message);
    if (
      !data ||
      typeof data.level !== "number" ||
      data.level < SENTRY_MIN_LEVEL
    ) {
      return;
    }

    const safeData = sanitizeForTelemetry(data);
    if (!isPlainRecord(safeData)) return;

    const captureContext = {
      contexts: {
        "Logger context": stringifyContextValues(safeData),
      },
      fingerprint: [options.serviceName, getMessage(safeData)],
      level: getSentryLevel(data.level),
    };

    const err = deserializeError(safeData.err);
    if (err) {
      Sentry.captureException(err, captureContext);
      return;
    }

    Sentry.captureMessage(getMessage(safeData), captureContext);
  },
});

const parseLogLine = (message: string): Record<string, unknown> | undefined => {
  try {
    const data = JSON.parse(message) as unknown;
    return isPlainRecord(data) ? data : undefined;
  } catch {
    return undefined;
  }
};

const getSentryLevel = (level: number): SentryLevel => {
  if (level >= 60) return "fatal";
  if (level >= 50) return "error";
  if (level >= 40) return "warning";
  if (level >= 30) return "info";
  return "debug";
};

const getMessage = (data: Record<string, unknown>): string => {
  const message = data.message ?? data.msg;
  return typeof message === "string" && message.length > 0
    ? message
    : "Application error";
};

const deserializeError = (value: unknown): Error | undefined => {
  if (value instanceof Error) return value;
  if (!isPlainRecord(value)) return undefined;

  const message =
    typeof value.message === "string" && value.message.length > 0
      ? value.message
      : "Application error";
  const err = new Error(message);
  if (typeof value.stack === "string") {
    err.stack = value.stack;
  }
  if (typeof value.name === "string") {
    err.name = value.name;
  }
  return err;
};

const stringifyContextValues = (
  value: Record<string, unknown>,
): Record<string, string> =>
  Object.fromEntries(
    Object.entries(value).map(([key, child]) => {
      const stringified =
        typeof child === "string" ? child : JSON.stringify(child);
      return [key, stringified ?? String(child)];
    }),
  );
