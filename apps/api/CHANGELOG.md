# @runsheet/api

## 0.1.0

### Minor Changes

- 2adcc0c: Add ephemeral realtime events backed by Valkey Pub/Sub, plus a workspace-scoped SSE endpoint. `@runsheet/pubsub` gains a `RealtimeClient` (Valkey Pub/Sub in deployed envs, an in-process client for local/test), a discriminated realtime event union (`attendee.updated`/`checked_in`/`item_issued`/`item_revoked`), and workspace-scoped channel names. The API exposes `GET /realtime/sse` — authenticated and fail-closed, subscribing only to the caller's own workspace channels (cross-workspace isolation) — and publishes best-effort realtime events after the check-in and update-attendee mutations commit. Dashboard consumption is intentionally deferred.

### Patch Changes

- 76fb932: Remove the dormant GCP integration now that Valkey on self-hosted VMs (Kamal) is the only deployed transport. The GCP Pub/Sub stack was retired in production but its code/dependencies lingered; this deletes them so the code matches the docs.
  - `@runsheet/pubsub`: removes the `providers/gcp` publisher + push route, drops `"gcp"` from `PUBSUB_PROVIDERS`/`CreatePublisherConfig`, and removes the `@google-cloud/pubsub` and `fastify` dependencies (the push route was their only consumer). Valkey Streams (`XREADGROUP`/`XACK`/`XAUTOCLAIM`) + Pub/Sub realtime and the in-memory test provider remain.
  - `@runsheet/observability`: removes the Google Cloud Logging backend and the Cloud Trace propagator (`@google-cloud/opentelemetry-cloud-trace-propagator`), along with the Cloud Run metadata wiring (`K_SERVICE`/`K_REVISION`/`GOOGLE_CLOUD_PROJECT`). Logging is now structured JSON on stdout; generic OTLP export is unchanged.
  - `@runsheet/config`: drops the GCP/Cloud Run observability env fields.
  - `@runsheet/api` / `@runsheet/worker`: drop the `@google-cloud/*` dependencies and the `RUNSHEET_EVENTS_PROVIDER=gcp` branch; the API events transport now resolves to `valkey` or the in-memory `local` provider only.

  The `check:pubsub-sync` and `check:required-env` guards were re-pointed from the removed GCP/Cloud Run Terraform stacks to the registry↔worker-handler contract and the Kamal deploy manifests, respectively.

- 2adcc0c: Add a Valkey provider behind the existing `@runsheet/pubsub` abstraction. Validated envelopes are published to per-channel Valkey **Streams** (durable worker triggers); the in-memory provider remains the local/test fallback. The API selects the transport via `RUNSHEET_EVENTS_PROVIDER` (`valkey` | `local`), `RUNSHEET_VALKEY_URL`, and `RUNSHEET_STREAM_MAXLEN`, failing fast in production when the local provider is selected or the Valkey URL is missing.
- Updated dependencies [2adcc0c]
- Updated dependencies [76fb932]
- Updated dependencies [2adcc0c]
- Updated dependencies [2adcc0c]
- Updated dependencies [2adcc0c]
  - @runsheet/pubsub@0.1.0
  - @runsheet/observability@0.0.1
  - @runsheet/config@0.0.1
  - @runsheet/billing@0.0.1
  - @runsheet/email@0.0.1
  - @runsheet/database@0.0.0
