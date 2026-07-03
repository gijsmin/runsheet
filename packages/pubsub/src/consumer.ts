import { decodeEnvelope } from "./envelope";
import { PubSubDecodeError, PubSubValidationError } from "./errors";
import {
  type PubSubTopicKey,
  type TopicPayload,
  topicEntriesByName,
} from "./registry";
import type {
  PubSubHandlers,
  ReceivedMessage,
  ReceivedMessageMetadata,
} from "./types";

/** Provider-supplied delivery context attached to the received message metadata. */
export type InterpretEnvelopeContext = {
  deliveryAttempt?: number;
  providerMessageId?: string;
};

/** Outcome of interpreting a raw message; mirrors the push-route response matrix. */
export type InterpretResult =
  | { status: "ok"; message: ReceivedMessage<PubSubTopicKey> }
  | { status: "decode_error"; error: PubSubDecodeError }
  | { status: "unknown_topic"; topic: string }
  | { status: "invalid_payload"; topic: string; error: PubSubValidationError };

/**
 * Decodes a raw message, resolves its topic, and validates the payload against
 * the registered topic schema, returning a typed `ReceivedMessage` on success.
 * Never throws — callers branch on `status`.
 */
export const interpretEnvelope = (
  raw: string | Buffer,
  context: InterpretEnvelopeContext = {},
): InterpretResult => {
  let envelopePayload: unknown;
  let envelopeTopic: string;
  let envelopeId: string;
  let baseMetadata: ReceivedMessageMetadata;
  try {
    const envelope = decodeEnvelope(raw);
    envelopePayload = envelope.payload;
    envelopeTopic = envelope.topic;
    envelopeId = envelope.id;
    baseMetadata = {
      ...envelope.metadata,
      ...(context.deliveryAttempt !== undefined
        ? { deliveryAttempt: context.deliveryAttempt }
        : {}),
      ...(context.providerMessageId !== undefined
        ? { providerMessageId: context.providerMessageId }
        : {}),
    };
  } catch (error) {
    if (error instanceof PubSubDecodeError) {
      return { status: "decode_error", error };
    }
    return {
      status: "decode_error",
      error: new PubSubDecodeError("unexpected decode failure", {
        cause: error,
      }),
    };
  }

  const entry = topicEntriesByName.get(envelopeTopic);
  if (!entry) {
    return { status: "unknown_topic", topic: envelopeTopic };
  }

  const result = entry.definition.schema.safeParse(envelopePayload);
  if (!result.success) {
    return {
      status: "invalid_payload",
      topic: envelopeTopic,
      error: new PubSubValidationError({
        topicKey: entry.key,
        topicName: envelopeTopic,
        issues: result.error.issues,
        cause: result.error,
      }),
    };
  }

  const message: ReceivedMessage<PubSubTopicKey> = {
    id: envelopeId,
    topic: entry.key,
    // Validated against the topic schema above; cast bridges the runtime-known
    // key to the compile-time payload union.
    payload: result.data as TopicPayload<PubSubTopicKey>,
    metadata: baseMetadata,
  };
  return { status: "ok", message };
};

/**
 * Invokes the registered handler for a message. Returns `"no_handler"` when no
 * handler is registered for the (known) topic. Handler errors propagate so the
 * caller (e.g. the stream consumer) can signal redelivery.
 */
export const dispatchMessage = async (
  handlers: PubSubHandlers,
  message: ReceivedMessage<PubSubTopicKey>,
): Promise<"handled" | "no_handler"> => {
  const handler = handlers[message.topic];
  if (!handler) {
    return "no_handler";
  }
  // Runtime guarantees `handler` only receives the message for its own topic;
  // the cast expresses that correlation the handler-map type cannot.
  await (handler as (m: ReceivedMessage<PubSubTopicKey>) => Promise<void>)(
    message,
  );
  return "handled";
};
