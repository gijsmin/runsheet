import { createRequire } from "node:module";
import type { LoggerOptions, Logger as PinoLogger } from "pino";
import { destination, multistream, pino } from "pino";
import { context } from "./context";
import {
  applyGoogleCloudLogging,
  type GoogleCloudLoggingOptions,
} from "./google-cloud-logging";
import { REDACT_PATHS } from "./redaction";
import { sanitizeLoggedRequest } from "./request-serializer";
import { createSentryLogStream } from "./sentry-log-stream";

export type Logger = PinoLogger;

export const LOG_LEVELS = [
  "fatal",
  "error",
  "warn",
  "info",
  "debug",
  "trace",
  "silent",
] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

export const isLogLevel = (value: unknown): value is LogLevel =>
  typeof value === "string" &&
  (LOG_LEVELS as readonly string[]).includes(value);

export type CreateLoggerOptions = {
  name: string;
  level: LogLevel;
  pretty: boolean;
  environment: "development" | "production" | "test";
  googleCloud?: GoogleCloudLoggingOptions | undefined;
  sentry?: boolean | undefined;
};

const STORE_KEY = "logger";
const require = createRequire(import.meta.url);
type PinoStream = NonNullable<Parameters<typeof pino>[1]>;
type PinoPrettyFactory = (options: {
  colorize: boolean;
  singleLine: boolean;
  translateTime: string;
  ignore: string;
}) => PinoStream;

const buildOptions = (opts: CreateLoggerOptions): LoggerOptions => {
  const options: LoggerOptions = {
    name: opts.name,
    level: opts.level,
    formatters: {
      bindings: () => ({}),
    },
    redact: {
      paths: [...REDACT_PATHS],
    },
    serializers: {
      req: sanitizeLoggedRequest,
    },
  };

  return opts.googleCloud
    ? applyGoogleCloudLogging(options, opts.googleCloud)
    : options;
};

const buildOutputStream = (opts: CreateLoggerOptions) => {
  if (opts.pretty && opts.environment !== "production") {
    const pinoPretty = require("pino-pretty") as PinoPrettyFactory;
    return pinoPretty({
      colorize: true,
      singleLine: true,
      translateTime: "SYS:standard",
      ignore: "pid,hostname",
    });
  }
  return destination(1);
};

const buildStream = (opts: CreateLoggerOptions): PinoStream => {
  const outputStream = buildOutputStream(opts);
  if (!opts.sentry || opts.level === "silent") return outputStream;

  return multistream([
    { stream: outputStream, level: opts.level },
    {
      stream: createSentryLogStream({ serviceName: opts.name }),
      level: "error",
    },
  ]);
};

/**
 * Create a fresh root logger from explicit options. App bootstrap calls this
 * once and registers the result via {@link setRootLogger} so the {@link logger}
 * Proxy and ALS helpers resolve to it.
 */
export const createLogger = (opts: CreateLoggerOptions): Logger =>
  pino(buildOptions(opts), buildStream(opts));

const SILENT_FALLBACK: Logger = pino({ level: "silent" });

let registeredRoot: Logger | null = null;

/**
 * Register the root logger used by the contextual {@link logger} Proxy when no
 * ALS-stored child is active. Call once during bootstrap.
 */
export const setRootLogger = (logger: Logger): void => {
  registeredRoot = logger;
};

/**
 * Retrieve the registered root logger, falling back to a silent logger when no
 * root has been registered yet (e.g. during early process startup or in unit
 * tests that don't call `initObservability`).
 */
export const getRootLogger = (): Logger => registeredRoot ?? SILENT_FALLBACK;

/**
 * Application logger. When called inside a `withLoggerContext` scope it resolves
 * to the contextual child logger from AsyncLocalStorage; otherwise falls through
 * to the registered root (or a silent fallback if none has been registered).
 */
export const logger: Logger = new Proxy(SILENT_FALLBACK, {
  get(_target, property) {
    const stored = context.enabled
      ? context.store.getStore()?.get(STORE_KEY)
      : undefined;
    const target = stored ?? getRootLogger();
    const value = Reflect.get(target, property);
    return typeof value === "function" ? value.bind(target) : value;
  },
});

/**
 * Add bindings to the current contextual logger (if any). Safe to call outside
 * a context scope — it's a no-op when there's no active store.
 */
export const pushLoggerContext = (bindings: Record<string, unknown>): void => {
  const store = context.store.getStore();
  if (!store) return;
  const stored = store.get(STORE_KEY);
  if (stored) {
    store.set(STORE_KEY, stored.child(bindings));
  }
};

/**
 * Run `fn` with `child` as the active contextual logger and return its result.
 * While `fn` (and any async continuation it returns) is on the stack, code that
 * uses `logger` will resolve to `child` (or any further child pushed via
 * `pushLoggerContext`).
 */
export const withLoggerContext = <T>(child: Logger, fn: () => T): T => {
  context.enabled = true;
  const store = new Map<string, Logger>();
  store.set(STORE_KEY, child);
  return context.store.run(store, fn);
};
