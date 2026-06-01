/**
 * Validates and performs a redirect to a Stripe-hosted URL returned by a
 * backend mutation. Allows exact host matches only — no wildcards.
 */

export type SafeNavResult =
  | { ok: true }
  | { ok: false; reason: "non-https" | "bad-host" | "invalid-url" };

const ALLOWED_HOSTS: ReadonlySet<string> = new Set([
  "checkout.stripe.com",
  "billing.stripe.com",
]);

/** Validates that `url` is an HTTPS URL on the Stripe checkout/portal hosts. */
export const assertSafeStripeUrl = (url: string): SafeNavResult => {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, reason: "invalid-url" };
  }
  if (parsed.protocol !== "https:") {
    return { ok: false, reason: "non-https" };
  }
  if (!ALLOWED_HOSTS.has(parsed.hostname.toLowerCase())) {
    return { ok: false, reason: "bad-host" };
  }
  return { ok: true };
};

/**
 * Top-level same-window navigation to Stripe Checkout. Returns the validation
 * result so callers can render an error if the URL is rejected; never throws.
 */
export const navigateToCheckout = (url: string): SafeNavResult => {
  const result = assertSafeStripeUrl(url);
  if (!result.ok) return result;
  window.location.assign(url);
  return result;
};

/**
 * Opens Stripe Customer Portal in a new tab. Falls back to same-window
 * navigation if the popup is blocked. Returns the validation result; never
 * throws.
 */
export const navigateToPortal = (url: string): SafeNavResult => {
  const result = assertSafeStripeUrl(url);
  if (!result.ok) return result;
  const win = window.open(url, "_blank", "noopener,noreferrer");
  if (!win) {
    window.location.assign(url);
  }
  return result;
};
