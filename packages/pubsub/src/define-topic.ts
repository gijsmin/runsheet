import type { z } from "zod";
import {
  DEFAULT_SCHEMA_VERSION,
  DeliveryPolicy,
  type PubSubChannel,
  type TopicKind,
} from "./constants";

/**
 * A typed topic definition: a stable name, the coarse `channel` it publishes to, a
 * delivery policy, a Zod payload schema, and optional metadata. The generic parameters
 * preserve the literal name and the schema's inferred payload type so the registry can
 * derive precise types.
 */
export type TopicDefinition<
  TName extends string = string,
  TSchema extends z.ZodType = z.ZodType,
> = {
  readonly name: TName;
  /** Coarse transport topic (one GCP Pub/Sub topic per channel) this event rides on. */
  readonly channel: PubSubChannel;
  /** Whether the topic is consumed; drives the registry↔infra guard. */
  readonly deliveryPolicy: DeliveryPolicy;
  readonly schema: TSchema;
  readonly schemaVersion: number;
  readonly description?: string;
  readonly kind?: TopicKind;
};

/** A topic definition with its generics erased — for registry-wide helpers. */
export type AnyTopicDefinition = TopicDefinition;

export type DefineTopicInput<
  TName extends string,
  TSchema extends z.ZodType,
> = {
  /** Stable, versioned topic name, e.g. `workspace.member.invited.v1`. */
  name: TName;
  /** Coarse transport topic this event is published to. */
  channel: PubSubChannel;
  /** Defaults to `futureOnly` — a reserved contract until a handler is wired. */
  deliveryPolicy?: DeliveryPolicy;
  /** Zod schema validated on publish and on receive. */
  schema: TSchema;
  /** Envelope schema version; defaults to `DEFAULT_SCHEMA_VERSION`. */
  schemaVersion?: number;
  description?: string;
  kind?: TopicKind;
};

/** Defines a topic, preserving its literal name and schema payload type. */
export const defineTopic = <TName extends string, TSchema extends z.ZodType>(
  input: DefineTopicInput<TName, TSchema>,
): TopicDefinition<TName, TSchema> => ({
  name: input.name,
  channel: input.channel,
  deliveryPolicy: input.deliveryPolicy ?? DeliveryPolicy.FutureOnly,
  schema: input.schema,
  schemaVersion: input.schemaVersion ?? DEFAULT_SCHEMA_VERSION,
  ...(input.description !== undefined
    ? { description: input.description }
    : {}),
  ...(input.kind !== undefined ? { kind: input.kind } : {}),
});
