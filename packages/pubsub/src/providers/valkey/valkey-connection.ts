import { Redis, type RedisOptions } from "ioredis";
import type { ValkeyLogger } from "./types";

/**
 * Builds a lazy ioredis connection to Valkey (Redis wire-compatible). `lazyConnect`
 * means construction never opens a socket — the first command connects — so building
 * a client at import time, or with no Valkey running, is safe.
 *
 * `maxRetriesPerRequest: null` is required for blocking stream reads (XREADGROUP
 * BLOCK), which must not be aborted by the per-request retry cap.
 *
 * An `error` listener is ALWAYS attached: an unhandled `error` event on an ioredis
 * client throws (Node EventEmitter semantics), which would crash the process when
 * Valkey is momentarily unavailable (e.g. at startup before the container is up).
 * With the listener, the error is logged (when a logger is given) and the client
 * keeps reconnecting via `retryStrategy`; command callers still see their own
 * rejections and handle them.
 */
export const createValkeyConnection = (
  url: string,
  options: RedisOptions = {},
  logger?: ValkeyLogger,
): Redis => {
  const connection = new Redis(url, {
    lazyConnect: true,
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
    retryStrategy: (attempt) => Math.min(attempt * 200, 5000),
    ...options,
  });
  connection.on("error", (error: unknown) => {
    logger?.error({ err: error, msg: "valkey.connection.error" });
  });
  return connection;
};
