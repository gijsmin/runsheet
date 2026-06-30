/**
 * Default poll interval for the outbox durability backstops. These are
 * low-frequency reconciliation loops, not the primary delivery path: the Valkey
 * stream consumer still drains committed rows in sub-second time. The backstop
 * only recovers rows a swallowed publish (or a crash between commit and publish)
 * stranded, so a coarse interval keeps the recovery window bounded without
 * competing with the consumer.
 */
export const OUTBOX_BACKSTOP_DEFAULT_POLL_INTERVAL_MS = 60_000;
