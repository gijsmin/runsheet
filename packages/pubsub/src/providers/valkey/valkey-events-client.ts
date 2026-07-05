import { withSpan } from "@runsheet/observability";
import type { Redis } from "ioredis";
import { buildValidatedEnvelope } from "../../publisher";
import {
  type PubSubTopicKey,
  pubsubTopics,
  type TopicPayload,
} from "../../registry";
import { streamNameForChannel } from "../../streams/stream-names";
import type {
  PublishOptions,
  PublishResult,
  PubSubPublisher,
} from "../../types";
import type { ValkeyConnectionRole, ValkeyEventsClientOptions } from "./types";
import { createValkeyConnection } from "./valkey-connection";
import { recordPublishFailure } from "./valkey-observability";
import { xaddEnvelope } from "./valkey-streams";

/** Default approximate stream length cap (overridable via RUNSHEET_STREAM_MAXLEN). */
const DEFAULT_STREAM_MAXLEN = 10_000;

/**
 * Valkey-backed publisher. Implements the shared {@link PubSubPublisher} contract by
 * appending validated envelopes to a per-channel Valkey Stream — a DURABLE worker
 * trigger. Stream consumption and realtime Pub/Sub reuse the same connection factory
 * and land in later phases.
 *
 * Connections are created lazily (ioredis `lazyConnect`), so constructing the client
 * never opens a socket — safe at import time and when Valkey is absent.
 */
export class ValkeyEventsClient implements PubSubPublisher {
  private readonly url: string;
  private readonly streamMaxLen: number;
  private readonly makeConnection: (role: ValkeyConnectionRole) => Redis;
  private commandConnection: Redis | undefined;

  constructor(options: ValkeyEventsClientOptions) {
    this.url = options.url;
    this.streamMaxLen = options.streamMaxLen ?? DEFAULT_STREAM_MAXLEN;
    this.makeConnection =
      options.createConnection ?? (() => createValkeyConnection(this.url));
  }

  /** Lazily-opened shared connection for non-blocking commands (XADD, XACK, …). */
  private command(): Redis {
    if (!this.commandConnection) {
      this.commandConnection = this.makeConnection("command");
    }
    return this.commandConnection;
  }

  async publish<TKey extends PubSubTopicKey>(
    topicKey: TKey,
    payload: TopicPayload<TKey>,
    options?: PublishOptions,
  ): Promise<PublishResult> {
    // Validate exactly like every other provider, then transport the envelope.
    const envelope = buildValidatedEnvelope(topicKey, payload, options);
    const { channel } = pubsubTopics[topicKey];
    const streamKey = streamNameForChannel(channel);
    // Producer span so a GraphQL mutation that emits an event shows the Valkey
    // append in its trace. Safe attributes only (bounded topic/stream, no payload).
    return withSpan(
      "valkey.publish",
      {
        kind: "producer",
        tracer: "@runsheet/pubsub/valkey",
        attributes: {
          "db.system": "redis",
          "valkey.operation": "publish",
          topic: topicKey,
          stream: streamKey,
        },
      },
      async () => {
        try {
          await xaddEnvelope(
            this.command(),
            streamKey,
            envelope,
            this.streamMaxLen,
          );
          // Return the app-level envelope id (not the stream entry id), matching
          // the in-memory provider so `messageId` is a stable idempotency key.
          return { messageId: envelope.id };
        } catch (error) {
          recordPublishFailure({ topic: topicKey, streamKey });
          throw error;
        }
      },
    );
  }

  /** Closes the command connection (no-op if it was never opened). */
  async close(): Promise<void> {
    if (this.commandConnection) {
      await this.commandConnection.quit();
      this.commandConnection = undefined;
    }
  }
}
