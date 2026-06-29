import { z } from "zod";
import { DeliveryPolicy, PubSubChannel, TopicKind } from "./constants";
import { type AnyTopicDefinition, defineTopic } from "./define-topic";

/** Local UUID payload primitive — keeps the package's only schema dep on zod. */
const idSchema = z.uuid();

/**
 * Central topic registry. Topic *contracts* only — no handler or business
 * logic, and no imports of app/database/worker code. Payloads use a local
 * UUID schema (`z.uuid()`).
 *
 * `workspaceMemberInvited`, `emailSendRequested`, and `billingActionRequested`
 * have live producers + worker handlers. The latter two are post-commit triggers
 * over the durable email/billing outboxes; there is no runtime poller fallback,
 * so publish failures need manual recovery. `attendeeInviteRequested` has a
 * handler but no live producer yet, and `invitationPdfGenerateRequested` is a
 * future-only contract — both remain illustrative.
 */
export const pubsubTopics = {
  workspaceMemberInvited: defineTopic({
    name: "workspace.member.invited.v1",
    channel: PubSubChannel.WorkspaceEvents,
    deliveryPolicy: DeliveryPolicy.Handled,
    kind: TopicKind.Event,
    description: "A workspace invitation was created for a prospective member.",
    schema: z.object({
      workspaceId: idSchema,
      invitationId: idSchema,
    }),
  }),
  attendeeInviteRequested: defineTopic({
    name: "attendee.invite.requested.v1",
    channel: PubSubChannel.WorkspaceEvents,
    deliveryPolicy: DeliveryPolicy.Handled,
    kind: TopicKind.Command,
    description:
      "Illustrative command: request to invite an attendee to an event.",
    schema: z.object({
      workspaceId: idSchema,
      eventId: idSchema,
      attendeeId: idSchema,
      invitationId: idSchema,
    }),
  }),
  emailSendRequested: defineTopic({
    name: "email.send.requested.v1",
    channel: PubSubChannel.Email,
    deliveryPolicy: DeliveryPolicy.Handled,
    kind: TopicKind.Command,
    description: "Push-only trigger to send a durable email outbox row by id.",
    schema: z.object({
      // The worker only needs the outbox id to load and send the row. Account-
      // level emails (password reset, verification, …) have no workspace, so
      // workspaceId is optional context (used for routing/observability only).
      outboxId: idSchema,
      workspaceId: idSchema.optional(),
    }),
  }),
  // Rides the existing workspace-events channel, so it needs no new GCP topic;
  // the worker dispatches per-event from the envelope topic name.
  billingActionRequested: defineTopic({
    name: "billing.action.requested.v1",
    channel: PubSubChannel.WorkspaceEvents,
    deliveryPolicy: DeliveryPolicy.Handled,
    kind: TopicKind.Command,
    description:
      "Push-only trigger to process a durable billing action outbox row by id.",
    schema: z.object({
      workspaceId: idSchema,
      outboxId: idSchema,
    }),
  }),
  invitationPdfGenerateRequested: defineTopic({
    name: "invitation.pdf.generate-requested.v1",
    channel: PubSubChannel.WorkspaceEvents,
    deliveryPolicy: DeliveryPolicy.FutureOnly,
    kind: TopicKind.Command,
    description:
      "Illustrative command: request to generate a PDF for an invitation.",
    schema: z.object({
      workspaceId: idSchema,
      invitationId: idSchema,
    }),
  }),
} as const;

export type TopicRegistry = typeof pubsubTopics;
export type PubSubTopicKey = keyof TopicRegistry;
export type PubSubTopicName = TopicRegistry[PubSubTopicKey]["name"];
export type TopicPayload<TKey extends PubSubTopicKey> = z.infer<
  TopicRegistry[TKey]["schema"]
>;

/** A `{ key, definition }` pair, correlated per topic key. */
export type TopicEntry = {
  [K in PubSubTopicKey]: { key: K; definition: TopicRegistry[K] };
}[PubSubTopicKey];

const topicEntriesByName: ReadonlyMap<string, TopicEntry> = new Map(
  (Object.keys(pubsubTopics) as PubSubTopicKey[]).map((key) => [
    pubsubTopics[key].name,
    // The cast restores the key/definition correlation the map literal erases.
    { key, definition: pubsubTopics[key] } as TopicEntry,
  ]),
);

/** Looks up the topic key + definition by its stable transport-independent name. */
export const getTopicEntryByName = (name: string): TopicEntry | undefined =>
  topicEntriesByName.get(name);

/** Returns the definition for a known topic key (compile-time checked). */
export const getTopicDefinitionByKey = <TKey extends PubSubTopicKey>(
  key: TKey,
): TopicRegistry[TKey] => pubsubTopics[key];

/** Defensive runtime lookup by key — returns `undefined` for unknown keys. */
export const findTopicDefinitionByKey = (
  key: string,
): AnyTopicDefinition | undefined =>
  Object.hasOwn(pubsubTopics, key)
    ? (pubsubTopics as Record<string, AnyTopicDefinition>)[key]
    : undefined;

/**
 * Distinct channels carrying at least one `Handled` topic — i.e. the channels a
 * consumer must subscribe to. The worker maps each to a Valkey Stream key.
 */
export const handledChannels = (): PubSubChannel[] => {
  const channels = new Set<PubSubChannel>();
  for (const key of Object.keys(pubsubTopics) as PubSubTopicKey[]) {
    const definition = pubsubTopics[key];
    if (definition.deliveryPolicy === DeliveryPolicy.Handled) {
      channels.add(definition.channel);
    }
  }
  return [...channels];
};
