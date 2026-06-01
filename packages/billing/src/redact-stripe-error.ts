/** Converts Stripe-facing errors to short operator-safe strings. */
export const redactStripeError = (
  err: unknown,
  fallback = "Stripe operation failed",
): string => {
  const name = err instanceof Error && err.name ? err.name : "Error";
  const message = err instanceof Error && err.message ? err.message : fallback;
  return `${name}: ${redactSensitiveFragments(message)}`.slice(0, 500);
};

/** Redacts URL and Stripe object-id fragments from operator-facing strings. */
export const redactSensitiveFragments = (value: string): string =>
  value
    .replace(/https?:\/\/\S+/gi, "[redacted_url]")
    .replace(
      /\b(?:cus|sub|evt|price|in|cs|pi|pm|ch|card)_[A-Za-z0-9_]+\b/g,
      "[redacted_id]",
    );
