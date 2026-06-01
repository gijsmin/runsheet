import type { ConfigContext } from "../context";

/**
 * Requires a secret to be present and at least `minLength` characters in
 * production (no-op outside production). Used for token/HMAC secrets.
 */
export function validateProductionSecret(
  value: string | undefined,
  key: string,
  ctx: ConfigContext,
  minLength = 32,
): void {
  if (!ctx.isProduction) return;
  if (!value) {
    ctx.addIssue(`${key} must be set to a non-empty value in production`, key);
    return;
  }
  if (value.length < minLength) {
    ctx.addIssue(
      `${key} must be at least ${minLength} characters in production`,
      key,
    );
  }
}
