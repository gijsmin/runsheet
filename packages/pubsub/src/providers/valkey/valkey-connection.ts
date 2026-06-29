import { Redis, type RedisOptions } from "ioredis";

/**
 * Builds a lazy ioredis connection to Valkey (Redis wire-compatible). `lazyConnect`
 * means construction never opens a socket — the first command connects — so building
 * a client at import time, or with no Valkey running, is safe.
 *
 * `maxRetriesPerRequest: null` is required for blocking stream reads (XREADGROUP
 * BLOCK), which must not be aborted by the per-request retry cap.
 */
export const createValkeyConnection = (
  url: string,
  options: RedisOptions = {},
): Redis =>
  new Redis(url, {
    lazyConnect: true,
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
    retryStrategy: (attempt) => Math.min(attempt * 200, 5000),
    ...options,
  });
