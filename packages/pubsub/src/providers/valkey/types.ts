import type { Redis } from "ioredis";

/** Minimal structural logger so the client never depends on a concrete logger. */
export type ValkeyLogger = {
  info: (obj: Record<string, unknown>) => void;
  warn: (obj: Record<string, unknown>) => void;
  error: (obj: Record<string, unknown>) => void;
};

/**
 * The role a connection plays. Stream consumers issue blocking reads, so they get
 * their own connection rather than sharing the command connection.
 */
export type ValkeyConnectionRole = "command" | "consumer";

export type ValkeyEventsClientOptions = {
  /** `redis://` or `rediss://` URL, e.g. `redis://:password@127.0.0.1:6379`. */
  url: string;
  /** Approximate MAXLEN trim applied on every XADD. Defaults to 10000. */
  streamMaxLen?: number;
  logger?: ValkeyLogger;
  /**
   * Injects connections for tests; otherwise real lazy ioredis clients are built
   * from {@link ValkeyEventsClientOptions.url}.
   */
  createConnection?: (role: ValkeyConnectionRole) => Redis;
};
