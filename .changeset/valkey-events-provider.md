---
"@runsheet/pubsub": minor
"@runsheet/api": patch
---

Add a Valkey provider behind the existing `@runsheet/pubsub` abstraction. Validated envelopes are published to per-channel Valkey **Streams** (durable worker triggers); the in-memory provider remains the local/test fallback. The API selects the transport via `RUNSHEET_EVENTS_PROVIDER` (`valkey` | `local` | `gcp`), `RUNSHEET_VALKEY_URL`, and `RUNSHEET_STREAM_MAXLEN`, failing fast in production when the local provider is selected or the Valkey URL is missing. GCP Pub/Sub is retained transitionally and removed in a later step.
