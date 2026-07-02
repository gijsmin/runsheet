import type { Redis } from "ioredis";
import { encodeEnvelope } from "../../envelope";
import type { Envelope } from "../../types";

/** Field name under which the JSON envelope is stored in each stream entry. */
const ENVELOPE_FIELD = "envelope";

/** A raw stream entry: the Valkey entry id plus the encoded envelope JSON. */
export type RawStreamEntry = {
  id: string;
  envelope: string;
};

export type ValkeyStreamStats = {
  length: number;
  pending: number;
  oldestPendingAgeMs: number | null;
};

/**
 * Appends an envelope to a stream, trimming to roughly `maxLen` entries. The `~`
 * (approximate) form lets Valkey trim on macro-node boundaries, which is far cheaper
 * than exact trimming. Returns the assigned stream entry id.
 */
export const xaddEnvelope = async (
  conn: Redis,
  streamKey: string,
  envelope: Envelope,
  maxLen: number,
): Promise<string> => {
  const id = await conn.xadd(
    streamKey,
    "MAXLEN",
    "~",
    maxLen,
    "*",
    ENVELOPE_FIELD,
    encodeEnvelope(envelope),
  );
  // XADD only returns null in NOMKSTREAM mode (not used here); treat as a failure.
  if (id === null) {
    throw new Error(`XADD returned null for stream "${streamKey}"`);
  }
  return id;
};

/**
 * Creates the consumer group if absent (MKSTREAM also creates the stream). The group
 * starts at the tail (`$`), so it only sees messages added after creation; anything
 * older is recovered by the durable DB outbox backstop, never replayed from the
 * stream. Idempotent — a pre-existing group raises `BUSYGROUP`, which is ignored.
 */
export const ensureConsumerGroup = async (
  conn: Redis,
  streamKey: string,
  group: string,
): Promise<void> => {
  try {
    await conn.xgroup("CREATE", streamKey, group, "$", "MKSTREAM");
  } catch (error) {
    if (error instanceof Error && error.message.includes("BUSYGROUP")) {
      return;
    }
    throw error;
  }
};

type XReadGroupReply = Array<
  [stream: string, entries: Array<[id: string, fields: string[]]>]
> | null;

/**
 * Reads up to `count` never-delivered messages (`>`) for `consumer`, blocking up to
 * `blockMs` for at least one. Returns `[]` on timeout.
 */
export const readGroup = async (
  conn: Redis,
  streamKey: string,
  group: string,
  consumer: string,
  options: { count: number; blockMs: number },
): Promise<RawStreamEntry[]> => {
  const reply = (await conn.xreadgroup(
    "GROUP",
    group,
    consumer,
    "COUNT",
    options.count,
    "BLOCK",
    options.blockMs,
    "STREAMS",
    streamKey,
    ">",
  )) as XReadGroupReply;

  if (!reply) {
    return [];
  }

  const entries: RawStreamEntry[] = [];
  for (const [, streamEntries] of reply) {
    for (const [id, fields] of streamEntries) {
      const envelope = readField(fields, ENVELOPE_FIELD);
      if (envelope !== undefined) {
        entries.push({ id, envelope });
      }
    }
  }
  return entries;
};

/** Acknowledges a processed entry so it leaves the group's pending list. */
export const xack = async (
  conn: Redis,
  streamKey: string,
  group: string,
  id: string,
): Promise<void> => {
  await conn.xack(streamKey, group, id);
};

type XPendingSummaryReply =
  | [
      count: number | string,
      minId: string | null,
      maxId: string | null,
      consumers: unknown[],
    ]
  | null;

export const readStreamStats = async (
  conn: Redis,
  streamKey: string,
  group: string,
  options: { now?: () => number } = {},
): Promise<ValkeyStreamStats> => {
  const length = Number(await conn.xlen(streamKey));
  try {
    const pending = (await conn.xpending(
      streamKey,
      group,
    )) as XPendingSummaryReply;
    const pendingCount = Number(pending?.[0] ?? 0);
    return {
      length,
      pending: pendingCount,
      oldestPendingAgeMs:
        pendingCount > 0 && pending?.[1]
          ? Math.max(
              0,
              (options.now?.() ?? Date.now()) - streamIdMillis(pending[1]),
            )
          : null,
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes("NOGROUP")) {
      return { length, pending: 0, oldestPendingAgeMs: null };
    }
    throw error;
  }
};

type XAutoClaimReply =
  | [cursor: string, entries: Array<[id: string, fields: string[]]>]
  | [
      cursor: string,
      entries: Array<[id: string, fields: string[]]>,
      deleted: string[],
    ]
  | null;

/**
 * Reclaims entries that have been pending (delivered but un-acked) longer than
 * `minIdleMs` — e.g. a handler that threw, or a consumer that crashed before
 * ack — reassigning them to `consumer` so they get reprocessed. This is the
 * minimal at-least-once safety net; a richer dead-letter/backoff policy is a TODO.
 * The durable DB outbox backstop remains the ultimate recovery path.
 */
export const xautoclaim = async (
  conn: Redis,
  streamKey: string,
  group: string,
  consumer: string,
  minIdleMs: number,
  count: number,
): Promise<RawStreamEntry[]> => {
  const reply = (await conn.xautoclaim(
    streamKey,
    group,
    consumer,
    minIdleMs,
    "0",
    "COUNT",
    count,
  )) as XAutoClaimReply;

  if (!reply) {
    return [];
  }

  const entries: RawStreamEntry[] = [];
  for (const [id, fields] of reply[1]) {
    const envelope = readField(fields, ENVELOPE_FIELD);
    if (envelope !== undefined) {
      entries.push({ id, envelope });
    }
  }
  return entries;
};

/** Reads a value from a flat `[field, value, field, value, …]` array. */
const readField = (fields: string[], name: string): string | undefined => {
  for (let i = 0; i + 1 < fields.length; i += 2) {
    if (fields[i] === name) {
      return fields[i + 1];
    }
  }
  return undefined;
};

const streamIdMillis = (id: string): number => Number(id.split("-")[0] ?? 0);
