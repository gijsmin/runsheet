---
"@runsheet/pubsub": minor
"@runsheet/api": minor
---

Add ephemeral realtime events backed by Valkey Pub/Sub, plus a workspace-scoped SSE endpoint. `@runsheet/pubsub` gains a `RealtimeClient` (Valkey Pub/Sub in deployed envs, an in-process client for local/test), a discriminated realtime event union (`attendee.updated`/`checked_in`/`item_issued`/`item_revoked`), and workspace-scoped channel names. The API exposes `GET /realtime/sse` — authenticated and fail-closed, subscribing only to the caller's own workspace channels (cross-workspace isolation) — and publishes best-effort realtime events after the check-in and update-attendee mutations commit. Dashboard consumption is intentionally deferred.
