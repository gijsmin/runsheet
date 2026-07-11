const BASE_DELAY_MS = 5_000;
const MAX_DELAY_MS = 300_000;
const JITTER_MS = 1_000;

/** Bounded exponential backoff with jitter: 5s, 10s, 20s … capped at 5 min. */
export const nextAttemptDelayMs = (attemptCount: number): number => {
  const exponential = BASE_DELAY_MS * 2 ** Math.max(0, attemptCount);
  return Math.min(exponential, MAX_DELAY_MS) + Math.random() * JITTER_MS;
};

export const nextAttemptAtIso = (attemptCount: number, now: Date): string =>
  new Date(now.getTime() + nextAttemptDelayMs(attemptCount)).toISOString();
