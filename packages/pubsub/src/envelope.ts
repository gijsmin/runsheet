import { randomUUID } from "node:crypto";
import { z } from "zod";
import { PubSubDecodeError } from "./errors";
import type { Envelope, MessageMetadata, PublishOptions } from "./types";

const messageMetadataSchema = z.object({
  correlationId: z.string().optional(),
  causationId: z.string().optional(),
  workspaceId: z.string().optional(),
  actorId: z.string().optional(),
  publishedAt: z.string(),
  schemaVersion: z.number(),
});

/**
 * Structural envelope schema. `payload` stays `unknown` on purpose — the decode
 * step must not trust the payload shape; final validation happens against the
 * registered topic schema (see `interpretEnvelope`).
 */
export const envelopeSchema = z.object({
  id: z.string(),
  topic: z.string(),
  payload: z.unknown(),
  metadata: messageMetadataSchema,
});

export type CreateEnvelopeArgs = {
  /** Stable, transport-independent topic name (never prefixed). */
  topicName: string;
  schemaVersion: number;
  payload: unknown;
  options?: PublishOptions;
};

/** Builds an envelope. `id` defaults to a UUID unless an `idempotencyKey` is given. */
export const createEnvelope = (args: CreateEnvelopeArgs): Envelope => {
  const options = args.options ?? {};
  const metadata: MessageMetadata = {
    publishedAt: new Date().toISOString(),
    schemaVersion: args.schemaVersion,
    ...(options.correlationId !== undefined
      ? { correlationId: options.correlationId }
      : {}),
    ...(options.causationId !== undefined
      ? { causationId: options.causationId }
      : {}),
    ...(options.workspaceId !== undefined
      ? { workspaceId: options.workspaceId }
      : {}),
    ...(options.actorId !== undefined ? { actorId: options.actorId } : {}),
  };
  return {
    id: options.idempotencyKey ?? randomUUID(),
    topic: args.topicName,
    payload: args.payload,
    metadata,
  };
};

export const encodeEnvelope = (envelope: Envelope): string =>
  JSON.stringify(envelope);

/** Parses raw bytes/string into a structurally-valid envelope; `payload` stays opaque. */
export const decodeEnvelope = (raw: string | Buffer): Envelope => {
  let json: unknown;
  try {
    const text = typeof raw === "string" ? raw : raw.toString("utf8");
    json = JSON.parse(text);
  } catch (error) {
    throw new PubSubDecodeError("message is not valid JSON", { cause: error });
  }

  const result = envelopeSchema.safeParse(json);
  if (!result.success) {
    throw new PubSubDecodeError("message is not a valid envelope", {
      cause: result.error,
    });
  }

  const parsed = result.data;
  // Rebuild metadata with conditional spreads so absent optional fields stay
  // absent (rather than becoming explicit `undefined`) under
  // `exactOptionalPropertyTypes`.
  const metadata: MessageMetadata = {
    publishedAt: parsed.metadata.publishedAt,
    schemaVersion: parsed.metadata.schemaVersion,
    ...(parsed.metadata.correlationId !== undefined
      ? { correlationId: parsed.metadata.correlationId }
      : {}),
    ...(parsed.metadata.causationId !== undefined
      ? { causationId: parsed.metadata.causationId }
      : {}),
    ...(parsed.metadata.workspaceId !== undefined
      ? { workspaceId: parsed.metadata.workspaceId }
      : {}),
    ...(parsed.metadata.actorId !== undefined
      ? { actorId: parsed.metadata.actorId }
      : {}),
  };

  return {
    id: parsed.id,
    topic: parsed.topic,
    payload: parsed.payload,
    metadata,
  };
};
