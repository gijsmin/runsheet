/**
 * A monotonic simulated clock. The seed stamps entities and their activity rows
 * from the same instant, then advances between logical actions, so a fresh seed
 * reads like history that accrued over weeks rather than all at once.
 */
export type SeedClock = {
  /** The current instant (does not advance). */
  now(): Date;
  /** Move the cursor forward and return the new instant. */
  advance(by: { minutes?: number; hours?: number; days?: number }): Date;
  /**
   * Jump to an absolute instant. Each event sets its own anchor (events have
   * independent timelines), so this may move backward relative to a previously
   * seeded event; `advance` then orders actions forward within that event.
   */
  set(at: Date): Date;
};

const MINUTE_MS = 60_000;

export const createSeedClock = (start: Date): SeedClock => {
  let cursor = start.getTime();
  return {
    now: () => new Date(cursor),
    advance: ({ minutes = 0, hours = 0, days = 0 }) => {
      cursor += (minutes + hours * 60 + days * 24 * 60) * MINUTE_MS;
      return new Date(cursor);
    },
    set: (at) => {
      cursor = at.getTime();
      return new Date(cursor);
    },
  };
};
