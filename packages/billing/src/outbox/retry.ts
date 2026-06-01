import { BACKOFF_MS, DEFAULT_MAX_ATTEMPTS } from "./shared";

/** Computes the next retry timestamp for a failed billing outbox attempt. */
export const computeBillingOutboxNextRetryAt = (
  attempts: number,
  now: Date = new Date(),
): Date => {
  const index = Math.min(Math.max(attempts - 1, 0), BACKOFF_MS.length - 1);
  const delayMs = BACKOFF_MS[index] ?? 86_400_000;
  return new Date(now.getTime() + delayMs);
};

/** Returns true when the next failed attempt should stop automatic retries. */
export const isBillingOutboxExhausted = (
  attempts: number,
  maxAttempts = DEFAULT_MAX_ATTEMPTS,
): boolean => attempts >= maxAttempts;
