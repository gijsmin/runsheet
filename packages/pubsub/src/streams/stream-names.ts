import type { PubSubChannel } from "../constants";

/**
 * Valkey Stream key prefix. Streams carry DURABLE worker triggers — one stream per
 * coarse {@link PubSubChannel}, mirroring the historical one-topic-per-channel model.
 * The per-event topic still travels in the envelope, so a consumer dispatches per
 * event exactly like the old push route did.
 *
 * Stream keys never leak outside `@runsheet/pubsub`: callers pass a channel, not a
 * raw string.
 */
export const RUNSHEET_STREAM_PREFIX = "runsheet:stream";

/** Stream key for a channel, e.g. `runsheet:stream:workspace-events`. */
export const streamNameForChannel = (channel: PubSubChannel): string =>
  `${RUNSHEET_STREAM_PREFIX}:${channel}`;
