import { dispatchMessage, interpretEnvelope } from "../consumer";
import { encodeEnvelope } from "../envelope";
import { buildValidatedEnvelope } from "../publisher";
import type { PubSubTopicKey, TopicPayload } from "../registry";
import type {
  Envelope,
  PublishOptions,
  PublishResult,
  PubSubHandlers,
  PubSubPublisher,
} from "../types";

export type PublishedMessage = {
  topicKey: PubSubTopicKey;
  envelope: Envelope;
};

/**
 * In-memory publisher for tests/local. Validates payloads exactly like the real
 * providers (same `buildValidatedEnvelope`), records envelopes for inspection,
 * and can optionally drive handlers directly via `dispatchTo`.
 */
export class InMemoryPubSubPublisher implements PubSubPublisher {
  readonly messages: PublishedMessage[] = [];

  publish<TKey extends PubSubTopicKey>(
    topicKey: TKey,
    payload: TopicPayload<TKey>,
    options?: PublishOptions,
  ): Promise<PublishResult> {
    let envelope: Envelope;
    try {
      // Validate exactly like the real providers; surface failures as a
      // rejected promise (not a sync throw) so the contract matches Valkey.
      envelope = buildValidatedEnvelope(topicKey, payload, options);
    } catch (error) {
      return Promise.reject(error);
    }
    this.messages.push({ topicKey, envelope });
    return Promise.resolve({ messageId: envelope.id });
  }

  /** Clears recorded messages. */
  reset(): void {
    this.messages.length = 0;
  }

  /** Decodes recorded envelopes and invokes the matching handlers in order. */
  async dispatchTo(handlers: PubSubHandlers): Promise<void> {
    for (const { envelope } of this.messages) {
      const result = interpretEnvelope(encodeEnvelope(envelope));
      if (result.status === "ok") {
        await dispatchMessage(handlers, result.message);
      }
    }
  }
}

export const createInMemoryPubSubPublisher = (): InMemoryPubSubPublisher =>
  new InMemoryPubSubPublisher();
