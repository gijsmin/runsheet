---
"@runsheet/pubsub": minor
"@runsheet/worker": minor
---

Consume durable worker triggers from Valkey Streams. `@runsheet/pubsub` gains a stream consumer (`startStreamConsumer`) that reads a consumer group, dispatches to the existing typed handlers, `XACK`s on success, leaves failed entries pending, and reclaims idle-pending entries via `XAUTOCLAIM`. The worker starts one consumer per handled channel (when `RUNSHEET_EVENTS_PROVIDER=valkey`), replacing the previous push-based consumer and its config. The email/billing DB-outbox backstop pollers are unchanged and remain the durability source of truth.
