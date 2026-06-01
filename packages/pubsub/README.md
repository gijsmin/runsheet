# @runsheet/pubsub

Provider-agnostic, typed publish/subscribe messaging. It defines stable topic
contracts (name + Zod schema), wraps every message in a versioned envelope, and
exposes a clean publisher interface plus consumer helpers. GCP Pub/Sub is the
only real provider today; an in-memory provider is included for tests/local.

## Why this abstraction exists

Async messaging in this repo previously ran on a Postgres-backed pg-boss queue
(the now-removed `@runsheet/jobs` package). This package replaces it with **one
typed surface** so application code publishes and handles messages without
importing provider SDKs. Swapping or adding a provider (AWS, NATS, Redis,
Postgres) is an adapter change under `providers/`, not an application change.
The durable outbox tables remain in place, while the worker runtime processes
email/billing rows only from Pub/Sub push triggers.

The package depends only on `zod` (and `fastify` for the GCP push route). It
does **not** depend on the database or any app package, and never holds business
logic.

## Difference from the former pg-boss queue

| | pg-boss queue (removed) | `@runsheet/pubsub` |
|---|---|---|
| Transport | A queue inside Postgres, polled by workers | A broker (GCP Pub/Sub) with topics + subscriptions |
| Delivery | Worker pulls due rows | Broker pushes to an HTTP endpoint (or a future pull consumer) |
| Portability | Tied to Postgres | Provider-agnostic; swap the adapter |
| Fan-out | One queue → its workers | One topic → many subscriptions |

pg-boss has been removed; the domain-event relay and package-level outbox worker
helpers remain available for tests/manual tooling but are not started by the
worker runtime. New async messaging goes through this package.

## Define a topic

Topics live in [`src/registry.ts`](src/registry.ts). Names are stable and
versioned. The naming convention encodes the event-vs-command distinction
(same transport API for both):

- **Event** — something already happened (past tense): `attendee.checked-in.v1`.
- **Command/job** — something should happen (a request): `email.send.requested.v1`.

```ts
import { z } from "zod";
import { defineTopic, PubSubChannel, TopicKind } from "@runsheet/pubsub";

const workspaceMemberInvited = defineTopic({
  name: "workspace.member.invited.v1",
  channel: PubSubChannel.WorkspaceEvents,
  kind: TopicKind.Event,
  schema: z.object({ workspaceId: z.uuid(), invitationId: z.uuid() }),
});
```

The central registry derives all the types you need:

```ts
import type {
  PubSubTopicKey, // "workspaceMemberInvited" | "attendeeInviteRequested" | ...
  PubSubTopicName, // "workspace.member.invited.v1" | ...
  TopicPayload, // TopicPayload<"workspaceMemberInvited"> = { workspaceId; invitationId }
} from "@runsheet/pubsub";
```

> Live topics with producers + worker handlers: `workspace.member.invited.v1`
> (additive event), and `email.send.requested.v1` + `billing.action.requested.v1`
> (post-commit outbox triggers — see *Outbox trigger pattern* below).
> `attendee.invite.requested.v1` and `invitation.pdf.generate-requested.v1` remain
> illustrative contracts (no live producer yet).

## Publish a message

The publisher is provider-agnostic. The payload is fully typed by the topic key,
validated against the topic schema before anything is sent, and an invalid
payload rejects with `PubSubValidationError` — it never reaches the provider.

```ts
import { createPublisher } from "@runsheet/pubsub";

const publisher = createPublisher({
  provider: "gcp",
  gcp: { projectId: env.GCP_PROJECT_ID },
});

await publisher.publish(
  "workspaceMemberInvited",
  { workspaceId, invitationId },
  { workspaceId, actorId: ctx.session.userId, correlationId: ctx.requestId },
);
```

`idempotencyKey` (in the options) becomes the envelope `id`, so a producer that
retries with the same key produces a message the consumer can de-duplicate.

## Register worker handlers

Handlers are a partial, fully-typed map of topic key → handler. Build them once
and mount the GCP push route on any Fastify instance:

```ts
import type { PubSubHandlers } from "@runsheet/pubsub";
import { registerGcpPubSubPushRoute } from "@runsheet/pubsub/providers/gcp";

export const pubsubHandlers: PubSubHandlers = {
  workspaceMemberInvited: async (message) => {
    // message.payload is typed as { workspaceId; invitationId }
  },
};

registerGcpPubSubPushRoute({ app, path: "/internal/pubsub/gcp", handlers: pubsubHandlers });
```

## How GCP push delivery works

`registerGcpPubSubPushRoute` registers a `POST` route that:

1. Optionally authenticates the request (`verifyRequest` → 401 on failure).
2. Parses the GCP push body and base64-decodes `message.data`.
3. Decodes the envelope and validates the payload against the **registered topic
   schema** (the wire payload is never trusted blindly).
4. Calls the matching handler and returns **204**.

To avoid infinite redelivery of messages that can never succeed, the route
returns **204** (acknowledges) for: a decode error, an unknown topic, an invalid
payload, and a known topic with no registered handler — each is logged and
surfaced via the `onInvalidMessage` / `onUnhandledTopic` hooks. A **handler error
is allowed to propagate** (non-2xx response) so GCP redelivers. Handlers receive
`deliveryAttempt` and `providerMessageId` in `message.metadata`; they never see
the raw GCP request body.

## Idempotency requirement

Pub/Sub-style delivery is **at-least-once** — a handler may run more than once for
the same message. **Handlers must be idempotent.** Use the metadata the package
surfaces to de-duplicate:

- `message.id` (stable; equals the producer's `idempotencyKey` when set)
- `message.topic`
- `message.metadata.correlationId`
- `message.metadata.workspaceId`

## Outbox trigger pattern

This package does **not** implement an outbox and adds **no database tables**.
When a publish must be consistent with a database transaction, keep the durable
outbox as the source of truth and use Pub/Sub only as a low-latency *trigger*.
This is how `email.send.requested.v1` and `billing.action.requested.v1` work:

1. Inside the DB transaction, write business data **and** the durable outbox row
   (`email_outbox` / `billing_action_outbox`).
2. **After commit**, best-effort publish the trigger carrying only IDs
   (`{ outboxId, workspaceId? }`). Catch + log a publish failure — never fail the
   request, because the row is already durable.
3. The worker handler loads the row by id (`claimById`), runs the existing
   send/dispatch logic, and **acks only once the row is settled** (sent / retry /
   failed / processed). A redelivered or already-processed row is a no-op (the
   claim skips it). A fresh `processing` lock returns non-2xx so GCP redelivers
   until the lease expires, at which point `claimById` can reclaim it by id. An
   unexpected error *before* the row is settled propagates (non-2xx) rather than
   silently acking.
4. **There is no poller fallback.** A post-commit publish failure leaves a
   committed row that is not processed automatically and needs manual recovery —
   the producer helper catches + logs it (`event: "pubsub.publish_failed"`,
   `manualRecoveryRequired: true`). See
   [`docs/pubsub-migration.md`](../../docs/pubsub-migration.md) for the tradeoff,
   manual recovery, and future reliability options.

Do **not** publish inside the transaction, and do **not** make irreversible work
(payments, anything where loss/duplication causes damage) raw-Pub/Sub-only — keep
it behind the outbox. For a purely additive, non-durable signal,
`workspace.member.invited.v1` shows the simpler "publish after commit, swallow
failures" shape with no outbox. See
[`docs/pubsub-migration.md`](../../docs/pubsub-migration.md) for per-flow status.

## Environment variables

Producer (API):

| Var | Default | Purpose |
|---|---|---|
| `PUBSUB_PROVIDER` | `in-memory` | `gcp` to publish to GCP Pub/Sub |
| `GCP_PROJECT_ID` | — | Required when provider is `gcp` (falls back to `GOOGLE_CLOUD_PROJECT`) |

GCP topic names are coarse channels such as `workspace-events` and `email`;
the envelope topic name (for example `workspace.member.invited.v1`) travels in
the message body and attributes. Dev and prod are separate projects, so there is
no environment prefix. Provision the channel topics under those exact names.

Consumer (worker push):

| Var | Default | Purpose |
|---|---|---|
| `PUBSUB_GCP_PUSH_ENABLED` | `false` | Start the push server |
| `PUBSUB_GCP_PUSH_PATH` | `/internal/pubsub/gcp` | Push route path |
| `PUBSUB_GCP_PUSH_PORT` | `3100` | Push server port |
| `PUBSUB_GCP_PUSH_HOST` | `0.0.0.0` | Push server host |
| `PUBSUB_GCP_PUSH_TOKEN` | — | Shared secret; required in production |

## Testing

Use the in-memory publisher (same validation as the real providers, records
published envelopes, can drive handlers):

```ts
import { createInMemoryPubSubPublisher } from "@runsheet/pubsub/testing";

const publisher = createInMemoryPubSubPublisher();
await publisher.publish("workspaceMemberInvited", { workspaceId, invitationId });
expect(publisher.messages).toHaveLength(1);
await publisher.dispatchTo(handlers); // optional: run handlers against recorded messages
```

## Future provider mapping

| Generic concept | GCP | AWS | Docker/local |
|---|---|---|---|
| Publisher | Pub/Sub topic publish | SNS publish | NATS / RabbitMQ / Postgres / Redis |
| Subscriber | Pub/Sub subscription | SQS queue subscribed to SNS | Consumer/worker |
| DLQ | Dead-letter topic | SQS DLQ | Provider-specific |
| Message attributes | Pub/Sub attributes | SNS/SQS attributes | Provider-specific metadata |

## Layout

```
src/
  constants.ts        topic-naming + concepts, provider list, defaults
  errors.ts           PubSubError + typed subclasses
  define-topic.ts     defineTopic() + TopicDefinition
  registry.ts         pubsubTopics + derived types + lookups
  types.ts            Envelope, PubSubPublisher, ReceivedMessage, handlers
  envelope.ts         create/encode/decode envelope helpers
  publisher.ts        buildValidatedEnvelope (shared validation path)
  consumer.ts         interpretEnvelope + dispatchMessage
  create-publisher.ts createPublisher() factory
  providers/gcp/      GcpPubSubPublisher + registerGcpPubSubPushRoute
  testing/            in-memory publisher (exported via "@runsheet/pubsub/testing")
```

Root export (`@runsheet/pubsub`) is provider-agnostic only. Provider code is
explicit: `@runsheet/pubsub/providers/gcp`. Test helpers: `@runsheet/pubsub/testing`.
