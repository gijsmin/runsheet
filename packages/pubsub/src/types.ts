import type { PubSubTopicKey, TopicPayload } from "./registry";

/** Envelope metadata shared by every message. Optional fields are omitted when absent. */
export type MessageMetadata = {
  correlationId?: string;
  causationId?: string;
  workspaceId?: string;
  actorId?: string;
  /** ISO-8601 timestamp set when the envelope was created. */
  publishedAt: string;
  schemaVersion: number;
};

/** The wire format. Every message is wrapped in an envelope; payload is opaque here. */
export type Envelope = {
  id: string;
  topic: string;
  payload: unknown;
  metadata: MessageMetadata;
};

export type PublishOptions = {
  correlationId?: string;
  causationId?: string;
  workspaceId?: string;
  actorId?: string;
  /** When provided, becomes the envelope `id` (instead of a generated UUID). */
  idempotencyKey?: string;
};

export type PublishResult = {
  messageId: string;
};

/** Provider-agnostic publisher. Apps depend on this, never on a provider type. */
export type PubSubPublisher = {
  publish<TKey extends PubSubTopicKey>(
    topicKey: TKey,
    payload: TopicPayload<TKey>,
    options?: PublishOptions,
  ): Promise<PublishResult>;
};

/** Metadata as seen by a handler, including provider-supplied delivery context. */
export type ReceivedMessageMetadata = MessageMetadata & {
  deliveryAttempt?: number;
  providerMessageId?: string;
};

/** A decoded, validated, fully-typed message handed to a handler. */
export type ReceivedMessage<TKey extends PubSubTopicKey> = {
  id: string;
  topic: TKey;
  payload: TopicPayload<TKey>;
  metadata: ReceivedMessageMetadata;
};

export type MessageHandler<TKey extends PubSubTopicKey> = (
  message: ReceivedMessage<TKey>,
) => Promise<void>;

/** A partial map of topic key → handler. Handlers must be idempotent. */
export type PubSubHandlers = {
  [TKey in PubSubTopicKey]?: MessageHandler<TKey>;
};
