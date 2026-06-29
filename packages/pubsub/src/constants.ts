/**
 * Topic naming + core concepts for `@runsheet/pubsub`.
 *
 * Topic names are stable and versioned. Recommended formats:
 *   - `entity.action.v1`           e.g. `attendee.checked-in.v1`
 *   - `domain.event-name.v1`       e.g. `workspace.member.invited.v1`
 *   - `command-name.requested.v1`  e.g. `email.send.requested.v1`
 *
 * Events vs commands (naming only — the transport API is the same for both):
 *   - Event   = something already happened (past tense): `attendee.checked-in.v1`.
 *   - Command = something should happen (a request):      `email.send.requested.v1`.
 *
 * Versioning: bump the `.vN` suffix (and the topic) for a breaking payload change
 * so old and new consumers can coexist during a rolling deploy.
 */

/** Default envelope schema version when a topic does not declare one. */
export const DEFAULT_SCHEMA_VERSION = 1;

/** Documents whether a topic models a past event or a requested command. */
export const TopicKind = {
  Event: "event",
  Command: "command",
} as const;

export type TopicKind = (typeof TopicKind)[keyof typeof TopicKind];

/** Providers supported by `createPublisher`. */
export const PUBSUB_PROVIDERS = ["gcp", "valkey", "in-memory"] as const;

export type PubSubProviderName = (typeof PUBSUB_PROVIDERS)[number];

/**
 * Coarse transport topics ("channels"). Many events ride on one channel; the event name
 * travels in the envelope (and a `topic` attribute) so the worker still dispatches
 * per-event. There is exactly one GCP Pub/Sub topic per channel, named after the channel.
 */
export const PubSubChannel = {
  Email: "email",
  Analytics: "analytics",
  ContactForm: "contact-form",
  WorkspaceEvents: "workspace-events",
} as const;

export type PubSubChannel = (typeof PubSubChannel)[keyof typeof PubSubChannel];

/**
 * Whether a topic is actually consumed. The registry↔infra guard uses this so an event on
 * a subscribed channel WITHOUT a worker handler is allowed only when it is explicitly
 * fire-and-forget or future-only.
 */
export const DeliveryPolicy = {
  /** A worker handler exists; the channel must have a push subscription. */
  Handled: "handled",
  /** Published but intentionally not consumed (best-effort; no handler required). */
  FireAndForget: "fireAndForget",
  /** Contract reserved for a future handler; not published/consumed yet. */
  FutureOnly: "futureOnly",
} as const;

export type DeliveryPolicy =
  (typeof DeliveryPolicy)[keyof typeof DeliveryPolicy];
