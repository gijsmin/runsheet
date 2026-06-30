# @runsheet/pubsub

Provider-agnostic, typed publish/subscribe messaging. It defines stable topic
contracts (name + Zod schema), wraps every message in a versioned envelope, and
exposes a clean publisher interface plus consumer helpers. **Valkey is the
deployed transport** (Streams for durable topics, Pub/Sub for realtime fan-out);
an in-memory provider is included for tests/local.

## Why this abstraction exists

Async messaging in this repo previously ran on a Postgres-backed pg-boss queue
(the now-removed `@runsheet/jobs` package). This package replaces it with **one
typed surface** so application code publishes and handles messages without
importing provider SDKs. Swapping or adding a provider (AWS, NATS, Redis,
Postgres) is an adapter change under `providers/`, not an application change.
The durable outbox tables remain in place; the worker runtime processes
email/billing rows from **Valkey stream** triggers, with a low-frequency
DB-outbox backstop poller as the durability net.

The package depends only on `ioredis` (the Valkey client) and `zod`. It does
**not** depend on the database or any app package, and never holds business logic.

## Difference from the former pg-boss queue

| | pg-boss queue (removed) | `@runsheet/pubsub` |
|---|---|---|
| Transport | A queue inside Postgres, polled by workers | A broker (Valkey) with streams + consumer groups |
| Delivery | Worker pulls due rows | Worker consumes a stream (`XREADGROUP`), acks on success |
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
  provider: "valkey",
  valkey: { url: env.RUNSHEET_VALKEY_URL },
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

Handlers are a partial, fully-typed map of topic key → handler. In deployment the
worker dispatches them from the **Valkey stream consumer** (`XREADGROUP` over a
consumer group):

```ts
import type { PubSubHandlers } from "@runsheet/pubsub";

export const pubsubHandlers: PubSubHandlers = {
  workspaceMemberInvited: async (message) => {
    // message.payload is typed as { workspaceId; invitationId }
  },
};
```

## How the Valkey stream consumer works

The **deployed** consumer reads each channel's Valkey stream with `XREADGROUP`
over a consumer group, `XACK`s on success, and uses `XAUTOCLAIM` to reclaim
stale-pending entries from a crashed replica. Delivery is at-least-once, so
handlers must be idempotent.

For each entry the consumer:

1. Decodes the envelope and validates the payload against the **registered topic
   schema** (the wire payload is never trusted blindly).
2. Dispatches to the matching handler on success.

To avoid infinitely retrying messages that can never succeed, the consumer
**acks (drops)** a decode error, an unknown topic, an invalid payload, and a
known topic with no registered handler — each is logged. A **handler error skips
the ack**, so the entry stays pending and is later reclaimed via `XAUTOCLAIM` and
retried.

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
   claim skips it). A fresh `processing` lock leaves the stream entry unacked so it
   is reclaimed and retried until the lease expires, at which point `claimById` can
   reclaim it by id. An unexpected error *before* the row is settled propagates
   (skipping the ack) rather than silently acking.
4. **A low-frequency DB-outbox backstop poller** recovers a stranded row when the
   post-commit publish fails (or the process crashes between commit and publish):
   the committed row stays `queued` / `pending` and the next backstop sweep claims
   and dispatches it. The producer helper still logs the swallowed publish failure
   (`event: "pubsub.publish_failed"`) as an alerting signal. See
   [`docs/pubsub-migration.md`](../../docs/pubsub-migration.md) for the model,
   recovery, and future reliability options.

Do **not** publish inside the transaction, and do **not** make irreversible work
(payments, anything where loss/duplication causes damage) raw-Pub/Sub-only — keep
it behind the outbox. For a purely additive, non-durable signal,
`workspace.member.invited.v1` shows the simpler "publish after commit, swallow
failures" shape with no outbox. See
[`docs/pubsub-migration.md`](../../docs/pubsub-migration.md) for per-flow status.

## Environment variables

Provider selection is per-app config; the deployed transport is **Valkey**:

| Var | Default | Purpose |
|---|---|---|
| `RUNSHEET_EVENTS_PROVIDER` | `valkey` in prod, `local` (in-memory) otherwise | Messaging transport for api/worker |
| `RUNSHEET_VALKEY_URL` | — | Required when the provider is `valkey` |

Valkey streams are keyed per channel (e.g. `email`, `workspace-events`); the
envelope topic name (for example `workspace.member.invited.v1`) travels in the
message body. Streams and consumer groups are created on demand — there is no
external topic provisioning.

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

## Provider mapping

| Generic concept | Valkey (deployed) | AWS | Docker/local |
|---|---|---|---|
| Publisher | Stream `XADD` (Pub/Sub publish for realtime) | SNS publish | NATS / RabbitMQ / Postgres / Redis |
| Subscriber | Consumer group `XREADGROUP` | SQS queue subscribed to SNS | Consumer/worker |
| DLQ | Dead-letter stream | SQS DLQ | Provider-specific |
| Message attributes | Envelope fields | SNS/SQS attributes | Provider-specific metadata |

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
  providers/valkey/   Valkey streams (XADD/XREADGROUP) + realtime client — the deployed transport
  testing/            in-memory publisher (exported via "@runsheet/pubsub/testing")
```

Root export (`@runsheet/pubsub`) is provider-agnostic only. Provider code is
explicit: `@runsheet/pubsub/providers/valkey` (deployed). Test helpers:
`@runsheet/pubsub/testing`.
