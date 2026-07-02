import type { Redis } from "ioredis";
import { dispatchMessage, interpretEnvelope } from "../../consumer";
import type { PubSubHandlers } from "../../types";
import type { ValkeyLogger } from "./types";
import {
  observeStreamDrop,
  observeStreamMessage,
} from "./valkey-observability";
import {
  ensureConsumerGroup,
  type RawStreamEntry,
  readGroup,
  xack,
  xautoclaim,
} from "./valkey-streams";

const DEFAULT_COUNT = 10;
const DEFAULT_BLOCK_MS = 5000;
const DEFAULT_RECLAIM_IDLE_MS = 60_000;
const ERROR_BACKOFF_MS = 1000;

export type StreamConsumerOptions = {
  /** A dedicated connection — blocking reads must not share the command socket. */
  connection: Redis;
  streamKey: string;
  group: string;
  /** Stable per-replica consumer name (e.g. `hostname:pid`). */
  consumer: string;
  handlers: PubSubHandlers;
  count?: number;
  blockMs?: number;
  reclaimIdleMs?: number;
  logger?: ValkeyLogger;
};

export type StreamConsumer = { stop: () => Promise<void> };

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Consumes a Valkey Stream under a consumer group and dispatches each message to
 * the typed handler registry. Delivery semantics:
 *
 *   - handler succeeds            → XACK (settled);
 *   - handler throws              → NO ack (stays pending; reclaimed via XAUTOCLAIM);
 *   - decode/unknown/invalid/no-handler → XACK to drop (poison or uninteresting).
 *
 * Handlers must be idempotent: a crash after processing but before XACK, or an
 * XAUTOCLAIM redelivery, can deliver the same message twice. The loop is
 * resilient to a missing/blipping Valkey — it logs, backs off, and retries — so
 * it never crashes the process with an unhandled rejection.
 */
export const startStreamConsumer = (
  options: StreamConsumerOptions,
): StreamConsumer => {
  const { connection, streamKey, group, consumer, handlers, logger } = options;
  const count = options.count ?? DEFAULT_COUNT;
  const blockMs = options.blockMs ?? DEFAULT_BLOCK_MS;
  const reclaimIdleMs = options.reclaimIdleMs ?? DEFAULT_RECLAIM_IDLE_MS;
  let running = true;
  let groupReady = false;

  const loop = (async () => {
    while (running) {
      try {
        if (!groupReady) {
          await ensureConsumerGroup(connection, streamKey, group);
          groupReady = true;
        }
        const reclaimed = await xautoclaim(
          connection,
          streamKey,
          group,
          consumer,
          reclaimIdleMs,
          count,
        );
        await handleEntries(reclaimed);

        const fresh = await readGroup(connection, streamKey, group, consumer, {
          count,
          blockMs,
        });
        await handleEntries(fresh);
      } catch (error) {
        if (!running) break;
        // A connection blip can leave the group unverified; re-ensure next pass.
        groupReady = false;
        logger?.error({
          err: error,
          msg: "valkey.stream.loop_error",
          streamKey,
          group,
        });
        await delay(ERROR_BACKOFF_MS);
      }
    }
  })();

  async function handleEntries(entries: RawStreamEntry[]): Promise<void> {
    for (const entry of entries) {
      if (!running) return;
      await handleEntry(entry);
    }
  }

  async function handleEntry(entry: RawStreamEntry): Promise<void> {
    const result = interpretEnvelope(entry.envelope);
    if (result.status !== "ok") {
      // Poison / uninteresting: ack to drop.
      observeStreamDrop({
        streamKey,
        reason: result.status,
        ...(result.status === "unknown_topic" ||
        result.status === "invalid_payload"
          ? { topic: result.topic }
          : {}),
      });
      logger?.warn({
        msg: "valkey.stream.dropped",
        reason: result.status,
        streamKey,
        id: entry.id,
        ...(result.status === "unknown_topic" ||
        result.status === "invalid_payload"
          ? { topic: result.topic }
          : {}),
      });
      await xack(connection, streamKey, group, entry.id);
      return;
    }

    const { message } = result;
    let dispatched = false;
    try {
      // "handled" or "no_handler" both return normally; only a throwing handler
      // skips the ack so the entry is retried.
      const outcome = await observeStreamMessage(
        { streamKey, message },
        async () => dispatchMessage(handlers, message),
      );
      dispatched = true;
      if (outcome === "no_handler") {
        logger?.warn({
          msg: "valkey.stream.dropped",
          reason: "no_handler",
          streamKey,
          id: entry.id,
          topic: message.topic,
        });
      }
    } catch (error) {
      logger?.error({
        err: error,
        msg: "valkey.stream.handler_failed",
        streamKey,
        id: entry.id,
        topic: message.topic,
        ...(message.metadata.workspaceId
          ? { workspaceId: message.metadata.workspaceId }
          : {}),
        ...(message.metadata.correlationId
          ? { correlationId: message.metadata.correlationId }
          : {}),
      });
    }

    if (dispatched) {
      await xack(connection, streamKey, group, entry.id);
    }
  }

  return {
    stop: async () => {
      running = false;
      // Force-close so a blocked XREADGROUP returns promptly; the loop sees
      // `running === false` and exits.
      connection.disconnect();
      await loop.catch(() => {});
    },
  };
};
