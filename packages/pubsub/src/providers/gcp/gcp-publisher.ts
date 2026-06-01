import { PubSub } from "@google-cloud/pubsub";
import { encodeEnvelope } from "../../envelope";
import { buildValidatedEnvelope } from "../../publisher";
import {
  getTopicDefinitionByKey,
  type PubSubTopicKey,
  type TopicPayload,
} from "../../registry";
import type {
  Envelope,
  PublishOptions,
  PublishResult,
  PubSubPublisher,
} from "../../types";
import type { GcpPubSubPublisherOptions } from "./types";

/** Builds GCP message attributes, omitting absent optional fields. */
const buildAttributes = (envelope: Envelope): Record<string, string> => {
  const attributes: Record<string, string> = {
    topic: envelope.topic,
    envelopeId: envelope.id,
    schemaVersion: String(envelope.metadata.schemaVersion),
  };
  if (envelope.metadata.correlationId !== undefined) {
    attributes.correlationId = envelope.metadata.correlationId;
  }
  if (envelope.metadata.workspaceId !== undefined) {
    attributes.workspaceId = envelope.metadata.workspaceId;
  }
  return attributes;
};

/** Publishes encoded envelopes to GCP Pub/Sub. */
export class GcpPubSubPublisher implements PubSubPublisher {
  private readonly client: PubSub;

  constructor(options: GcpPubSubPublisherOptions) {
    this.client =
      options.pubSubClient ?? new PubSub({ projectId: options.projectId });
  }

  async publish<TKey extends PubSubTopicKey>(
    topicKey: TKey,
    payload: TopicPayload<TKey>,
    options?: PublishOptions,
  ): Promise<PublishResult> {
    const envelope = buildValidatedEnvelope(topicKey, payload, options);
    // Publish to the coarse CHANNEL (one GCP topic per channel; names are identical across
    // the separate dev/prd projects — no prefixing). The event name rides in the envelope +
    // the `topic` attribute, so the worker still dispatches per-event.
    const { channel } = getTopicDefinitionByKey(topicKey);
    const messageId = await this.client.topic(channel).publishMessage({
      data: Buffer.from(encodeEnvelope(envelope), "utf8"),
      attributes: buildAttributes(envelope),
    });
    return { messageId };
  }
}
