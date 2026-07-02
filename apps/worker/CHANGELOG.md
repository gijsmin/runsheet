# @runsheet/worker

## 0.1.0

### Minor Changes

- 2adcc0c: Consume durable worker triggers from Valkey Streams. `@runsheet/pubsub` gains a stream consumer (`startStreamConsumer`) that reads a consumer group, dispatches to the existing typed handlers, `XACK`s on success, leaves failed entries pending, and reclaims idle-pending entries via `XAUTOCLAIM`. The worker starts one consumer per handled channel (when `RUNSHEET_EVENTS_PROVIDER=valkey`), replacing the previous push-based consumer and its config. The email/billing DB-outbox backstop pollers are unchanged and remain the durability source of truth.

### Patch Changes

- 76fb932: Remove the dormant GCP integration now that Valkey on self-hosted VMs (Kamal) is the only deployed transport. The GCP Pub/Sub stack was retired in production but its code/dependencies lingered; this deletes them so the code matches the docs.
  - `@runsheet/pubsub`: removes the `providers/gcp` publisher + push route, drops `"gcp"` from `PUBSUB_PROVIDERS`/`CreatePublisherConfig`, and removes the `@google-cloud/pubsub` and `fastify` dependencies (the push route was their only consumer). Valkey Streams (`XREADGROUP`/`XACK`/`XAUTOCLAIM`) + Pub/Sub realtime and the in-memory test provider remain.
  - `@runsheet/observability`: removes the Google Cloud Logging backend and the Cloud Trace propagator (`@google-cloud/opentelemetry-cloud-trace-propagator`), along with the Cloud Run metadata wiring (`K_SERVICE`/`K_REVISION`/`GOOGLE_CLOUD_PROJECT`). Logging is now structured JSON on stdout; generic OTLP export is unchanged.
  - `@runsheet/config`: drops the GCP/Cloud Run observability env fields.
  - `@runsheet/api` / `@runsheet/worker`: drop the `@google-cloud/*` dependencies and the `RUNSHEET_EVENTS_PROVIDER=gcp` branch; the API events transport now resolves to `valkey` or the in-memory `local` provider only.

  The `check:pubsub-sync` and `check:required-env` guards were re-pointed from the removed GCP/Cloud Run Terraform stacks to the registry↔worker-handler contract and the Kamal deploy manifests, respectively.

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
