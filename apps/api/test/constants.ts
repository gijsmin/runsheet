import os from "node:os";

/**
 * Number of parallel Vitest workers — and per-worker test databases — for the
 * integration suite. Override via INTEGRATION_TEST_WORKERS. Clamped so we never
 * oversubscribe small CI runners or exhaust Postgres connections.
 */
const detected = os.availableParallelism?.() ?? os.cpus().length;
const override = Number(process.env.INTEGRATION_TEST_WORKERS);

export const INTEGRATION_TEST_WORKERS =
  Number.isInteger(override) && override > 0
    ? override
    : Math.max(2, Math.min(6, detected - 1));
