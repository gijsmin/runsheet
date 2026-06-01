import type { EmailWorkerConfig } from "./config";

const JITTER_FRACTION = 0.2;

/**
 * Compute next-attempt delay in ms with `min(base * 2^attempts, max)` and
 * ±20% jitter. `attempts` is the next attempt number (1-based for the first
 * retry).
 */
export const computeBackoffMs = (
  attempts: number,
  config: Pick<EmailWorkerConfig, "backoffBaseMs" | "backoffMaxMs">,
  rng: () => number = Math.random,
): number => {
  const exp = config.backoffBaseMs * 2 ** Math.max(0, attempts - 1);
  const base = Math.min(exp, config.backoffMaxMs);
  const jitter = base * JITTER_FRACTION * (rng() * 2 - 1);
  return Math.max(0, Math.round(base + jitter));
};

/** Convenience: returns the absolute Date for `now + computeBackoffMs(...)`. */
export const computeNextAttemptAt = (
  attempts: number,
  config: Pick<EmailWorkerConfig, "backoffBaseMs" | "backoffMaxMs">,
  now: Date = new Date(),
  rng: () => number = Math.random,
): Date => new Date(now.getTime() + computeBackoffMs(attempts, config, rng));
