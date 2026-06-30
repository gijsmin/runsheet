import { createEnvelope } from "./envelope";
import { PubSubValidationError, UnknownPubSubTopicError } from "./errors";
import {
  findTopicDefinitionByKey,
  type PubSubTopicKey,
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
  const definition = findTopicDefinitionByKey(topicKey);
  if (!definition) {
    throw new UnknownPubSubTopicError(topicKey);
  }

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
