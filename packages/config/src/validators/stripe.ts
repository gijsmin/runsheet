import type { ConfigContext } from "../context";

const STRIPE_SECRET_KEY_PATTERN = /^sk_(test|live)_/;

/**
 * Records an issue when `STRIPE_SECRET_KEY` is set but is not a test/live secret
 * key. Shared by the API and worker stripe slices.
 */
export function validateStripeSecretKeyFormat(
  secretKey: string | undefined,
  ctx: ConfigContext,
): void {
  if (secretKey && !STRIPE_SECRET_KEY_PATTERN.test(secretKey)) {
    ctx.addIssue(
      "STRIPE_SECRET_KEY must start with sk_test_ or sk_live_",
      "STRIPE_SECRET_KEY",
    );
  }
}
