import { TraceFlags, trace } from "@opentelemetry/api";
import type { LevelWithSilent, LoggerOptions } from "pino";
import { isPlainRecord } from "./guards";

export type GoogleCloudLoggingOptions = {
  projectId?: string;
  serviceName: string;
  serviceVersion?: string;
};

const PINO_LEVEL_TO_SEVERITY: Partial<Record<LevelWithSilent, string>> = {
  trace: "DEBUG",
  debug: "DEBUG",
  info: "INFO",
  warn: "WARNING",
  error: "ERROR",
  fatal: "CRITICAL",
};

/** Returns the Cloud Logging severity fields for a Pino level. */
export const formatGoogleCloudLevel = (
  label: string,
  level: number,
): Record<string, unknown> => ({
  severity: PINO_LEVEL_TO_SEVERITY[label as LevelWithSilent] ?? "INFO",
  level,
});

/** Adds Google Cloud Logging and Error Reporting fields to a structured log entry. */
export const formatGoogleCloudLogEntry = (
  entry: Record<string, unknown>,
  options: GoogleCloudLoggingOptions,
): Record<string, unknown> => {
  const spanContext = trace.getActiveSpan()?.spanContext();
  const traceId =
    getString(entry.traceId) ??
    getString(entry.trace_id) ??
    spanContext?.traceId;
  const spanId =
    getString(entry.spanId) ?? getString(entry.span_id) ?? spanContext?.spanId;
  const traceFlags =
    getNumber(entry.traceFlags) ??
    getNumber(entry.trace_flags) ??
    spanContext?.traceFlags;

  if (traceId) {
    entry["logging.googleapis.com/trace"] = formatTraceName(
      traceId,
      options.projectId,
    );
  }
  if (spanId) {
    entry["logging.googleapis.com/spanId"] = spanId;
  }
  if (traceFlags !== undefined && (traceFlags & TraceFlags.SAMPLED) === 1) {
    entry["logging.googleapis.com/trace_sampled"] = true;
  }

  delete entry.traceId;
  delete entry.trace_id;
  delete entry.spanId;
  delete entry.span_id;
  delete entry.traceFlags;
  delete entry.trace_flags;

  entry.serviceContext = {
    service: options.serviceName,
    ...(options.serviceVersion ? { version: options.serviceVersion } : {}),
  };

  const stack = getErrorStack(entry.err);
  if (stack) {
    entry.stack_trace = stack;
  }

  return entry;
};

/** Adds Cloud Logging options to a Pino config object. */
export const applyGoogleCloudLogging = (
  config: LoggerOptions,
  options: GoogleCloudLoggingOptions,
): LoggerOptions => {
  config.messageKey = "message";
  config.formatters = {
    ...config.formatters,
    level: formatGoogleCloudLevel,
    log: (entry) => formatGoogleCloudLogEntry(entry, options),
  };
  config.hooks = {
    ...config.hooks,
    logMethod(inputArgs, method) {
      const [firstArg, ...remainingArgs] = inputArgs;
      if (isPlainRecord(firstArg) && firstArg.msg !== undefined) {
        firstArg.message = firstArg.msg;
        delete firstArg.msg;
      }
      return method.apply(this, [firstArg, ...remainingArgs]);
    },
  };

  return config;
};

const formatTraceName = (
  traceId: string,
  projectId: string | undefined,
): string => {
  if (traceId.startsWith("projects/")) return traceId;
  return projectId ? `projects/${projectId}/traces/${traceId}` : traceId;
};

const getString = (value: unknown): string | undefined =>
  typeof value === "string" && value.length > 0 ? value : undefined;

const getNumber = (value: unknown): number | undefined => {
  if (typeof value === "number") return value;
  if (typeof value !== "string" || value.length === 0) return undefined;
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? undefined : parsed;
};

const getErrorStack = (value: unknown): string | undefined => {
  if (value instanceof Error) return value.stack;
  if (isPlainRecord(value) && typeof value.stack === "string") {
    return value.stack;
  }
  return undefined;
};
