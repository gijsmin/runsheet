import { isPlainRecord } from "./guards";

const REDACTED = "[redacted]";
const CIRCULAR = "[circular]";
const DEPTH_LIMITED = "[depth-limited]";

// Bounds on recursion and breadth so a pathological log/error context can't blow
// the stack or ship an oversized payload to Sentry.
const MAX_DEPTH = 10;
const MAX_ARRAY_ELEMENTS = 50;

const SENSITIVE_KEY_PATTERN =
  /authorization|cookie|password|secret|token|hash|api[_-]?key|private[_-]?key|dsn|database[_-]?url|raw[_-]?url|file[_-]?url|download[_-]?url|storage[_-]?url|invite[_-]?(link|url)|reset[_-]?url|verify[_-]?url|recipient[_-]?email|provider[_-]?api[_-]?key|smtp[_-]?password|sentry[_-]?(dsn|auth[_-]?token)|otel[_-]?exporter[_-]?otlp[_-]?headers/i;
const URL_KEY_PATTERN = /url|uri|href|redirect|callback/i;

/**
 * Redacts sensitive fields from telemetry payloads before they leave the
 * process. Returns a structurally-equivalent copy with sensitive values
 * replaced; the generic return type mirrors the input for ergonomic call sites.
 */
export const sanitizeForTelemetry = <T>(value: T): T =>
  sanitizeValue(value, new WeakSet<object>(), 0) as T;

const sanitizeValue = (
  value: unknown,
  seen: WeakSet<object>,
  depth: number,
): unknown => {
  if (!isSanitizableObject(value)) return value;
  if (seen.has(value)) return CIRCULAR;
  if (depth >= MAX_DEPTH) return DEPTH_LIMITED;
  seen.add(value);

  if (Array.isArray(value)) {
    return sanitizeArray(value, seen, depth);
  }

  const sanitized: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    sanitized[key] = sanitizeField(key, child, seen, depth);
  }
  return sanitized;
};

const sanitizeArray = (
  value: unknown[],
  seen: WeakSet<object>,
  depth: number,
): unknown[] => {
  const sanitized = value
    .slice(0, MAX_ARRAY_ELEMENTS)
    .map((item) => sanitizeValue(item, seen, depth + 1));
  const overflow = value.length - MAX_ARRAY_ELEMENTS;
  if (overflow > 0) {
    sanitized.push(`[+${overflow} more]`);
  }
  return sanitized;
};

const sanitizeField = (
  key: string,
  value: unknown,
  seen: WeakSet<object>,
  depth: number,
): unknown => {
  if (SENSITIVE_KEY_PATTERN.test(key)) return REDACTED;
  if (typeof value === "string" && URL_KEY_PATTERN.test(key)) {
    return sanitizeUrlLikeString(value);
  }
  return sanitizeValue(value, seen, depth + 1);
};

const isSanitizableObject = (
  value: unknown,
): value is Record<string, unknown> | unknown[] =>
  Array.isArray(value) || isPlainRecord(value);

const sanitizeUrlLikeString = (value: string): string => {
  const hashIndex = value.indexOf("#");
  const queryIndex = value.indexOf("?");
  const firstSensitiveIndex = [hashIndex, queryIndex]
    .filter((index) => index >= 0)
    .sort((left, right) => left - right)[0];

  return firstSensitiveIndex === undefined
    ? value
    : value.slice(0, firstSensitiveIndex);
};
