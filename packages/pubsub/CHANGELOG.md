# @runsheet/pubsub

## 0.1.0

### Minor Changes

- 2adcc0c: Add ephemeral realtime events backed by Valkey Pub/Sub, plus a workspace-scoped SSE endpoint. `@runsheet/pubsub` gains a `RealtimeClient` (Valkey Pub/Sub in deployed envs, an in-process client for local/test), a discriminated realtime event union (`attendee.updated`/`checked_in`/`item_issued`/`item_revoked`), and workspace-scoped channel names. The API exposes `GET /realtime/sse` — authenticated and fail-closed, subscribing only to the caller's own workspace channels (cross-workspace isolation) — and publishes best-effort realtime events after the check-in and update-attendee mutations commit. Dashboard consumption is intentionally deferred.
- 2adcc0c: Add a Valkey provider behind the existing `@runsheet/pubsub` abstraction. Validated envelopes are published to per-channel Valkey **Streams** (durable worker triggers); the in-memory provider remains the local/test fallback. The API selects the transport via `RUNSHEET_EVENTS_PROVIDER` (`valkey` | `local`), `RUNSHEET_VALKEY_URL`, and `RUNSHEET_STREAM_MAXLEN`, failing fast in production when the local provider is selected or the Valkey URL is missing.
- 2adcc0c: Consume durable worker triggers from Valkey Streams. `@runsheet/pubsub` gains a stream consumer (`startStreamConsumer`) that reads a consumer group, dispatches to the existing typed handlers, `XACK`s on success, leaves failed entries pending, and reclaims idle-pending entries via `XAUTOCLAIM`. The worker starts one consumer per handled channel (when `RUNSHEET_EVENTS_PROVIDER=valkey`), replacing the previous push-based consumer and its config. The email/billing DB-outbox backstop pollers are unchanged and remain the durability source of truth.

### Patch Changes

- 76fb932: Remove the dormant GCP integration now that Valkey on self-hosted VMs (Kamal) is the only deployed transport. The GCP Pub/Sub stack was retired in production but its code/dependencies lingered; this deletes them so the code matches the docs.
  - `@runsheet/pubsub`: removes the `providers/gcp` publisher + push route, drops `"gcp"` from `PUBSUB_PROVIDERS`/`CreatePublisherConfig`, and removes the `@google-cloud/pubsub` and `fastify` dependencies (the push route was their only consumer). Valkey Streams (`XREADGROUP`/`XACK`/`XAUTOCLAIM`) + Pub/Sub realtime and the in-memory test provider remain.
  - `@runsheet/observability`: removes the Google Cloud Logging backend and the Cloud Trace propagator (`@google-cloud/opentelemetry-cloud-trace-propagator`), along with the Cloud Run metadata wiring (`K_SERVICE`/`K_REVISION`/`GOOGLE_CLOUD_PROJECT`). Logging is now structured JSON on stdout; generic OTLP export is unchanged.
  - `@runsheet/config`: drops the GCP/Cloud Run observability env fields.
  - `@runsheet/api` / `@runsheet/worker`: drop the `@google-cloud/*` dependencies and the `RUNSHEET_EVENTS_PROVIDER=gcp` branch; the API events transport now resolves to `valkey` or the in-memory `local` provider only.

  The `check:pubsub-sync` and `check:required-env` guards were re-pointed from the removed GCP/Cloud Run Terraform stacks to the registry↔worker-handler contract and the Kamal deploy manifests, respectively.

- 2adcc0c: Attach an `error` listener to every Valkey connection. An unhandled `error` event on an ioredis client throws (Node EventEmitter semantics), which would crash the worker if Valkey is momentarily unavailable (e.g. at startup before the container is up). The connection now logs and keeps reconnecting via its retry strategy; command callers still receive and handle their own rejections.
- Updated dependencies [76fb932]
  - @runsheet/observability@0.0.1
