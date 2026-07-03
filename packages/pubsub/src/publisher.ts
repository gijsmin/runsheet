import type { AnyTopicDefinition } from "./define-topic";
import { createEnvelope } from "./envelope";
import { PubSubValidationError, UnknownPubSubTopicError } from "./errors";
import {
  type PubSubTopicKey,
  pubsubTopics,
  type TopicPayload,
} from "./registry";
import type { Envelope, PublishOptions } from "./types";

/**
 * Validates a payload against its topic schema and builds the envelope.
 *
 * Every provider (Valkey, in-memory, future) goes through this, so validation is
 * identical everywhere and provider adapters only ever transport an
 * already-validated envelope. Invalid payloads throw before any transport.
 */
export const buildValidatedEnvelope = <TKey extends PubSubTopicKey>(
  topicKey: TKey,
  payload: TopicPayload<TKey>,
  options?: PublishOptions,
): Envelope => {
  // Defensive runtime guard: `topicKey` is compile-time valid, but a caller
  // reaching in via a type escape still throws instead of publishing junk.
  if (!Object.hasOwn(pubsubTopics, topicKey)) {
    throw new UnknownPubSubTopicError(topicKey);
  }
  const definition = (pubsubTopics as Record<string, AnyTopicDefinition>)[
    topicKey
  ] as AnyTopicDefinition;

  const result = definition.schema.safeParse(payload);
  if (!result.success) {
    throw new PubSubValidationError({
      topicKey,
      topicName: definition.name,
      issues: result.error.issues,
      cause: result.error,
    });
  }

  return createEnvelope({
    topicName: definition.name,
    schemaVersion: definition.schemaVersion,
    payload: result.data,
    ...(options !== undefined ? { options } : {}),
  });
};
