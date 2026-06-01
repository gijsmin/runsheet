import type { ConfigContext } from "../context";

/**
 * Records an issue when `value` is missing in production. Defaults to the
 * message `${key} must be set in production`; pass `message` to override.
 */
export function requireInProduction(
  ctx: ConfigContext,
  key: string,
  value: unknown,
  message = `${key} must be set in production`,
): void {
  if (ctx.isProduction && !value) {
    ctx.addIssue(message, key);
  }
}

/**
 * In production, records one issue for the first missing entry (the
 * `[key, value]` find-first pattern). `message` builds the text from that key.
 */
export function requireAllInProduction(
  ctx: ConfigContext,
  entries: ReadonlyArray<readonly [key: string, value: unknown]>,
  message: (key: string) => string,
): void {
  if (!ctx.isProduction) return;
  const missing = entries.find(([, value]) => !value);
  if (missing) {
    ctx.addIssue(message(missing[0]), missing[0]);
  }
}
