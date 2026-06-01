# Overview — Target Architecture

The target runtime for Runsheet: **two Cloud Run services** (`api`, `worker`) behind Cloudflare, backed by Cloud SQL
Postgres, with async work delivered through Pub/Sub and objects stored in Cloudflare R2; secrets come from GCP Secret
Manager. The **two frontends** (`web` marketing, `dashboard`) are **static Cloudflare Pages** sites — not Cloud Run.

> **Updated by [ADR 0010](../adr/0010-separate-marketing-and-dashboard.md)** (amends
> [0002](../adr/0002-use-cloud-run-not-kubernetes.md), supersedes [0009](../adr/0009-ssr-web-on-cloud-run.md)):
> marketing (`apps/web`) and the dashboard (`apps/dashboard`) are static Cloudflare Pages projects. Only `api` and
> `worker` run on Cloud Run. There is no SSR `web` Cloud Run service. Prd domain `runsheet.events`, dev domain
> `dev.runsheet.events`. See [cloudflare-pages.md](cloudflare-pages.md).

See [implementation-roadmap.md](implementation-roadmap.md) for build order. The GCP runtime is mostly the destination
(foundation stacks are defined; Cloud Run is not built yet); the Cloudflare Pages / DNS / R2 stacks exist in Terraform
today (`infra/live/<env>/cloudflare-*`).

## 1. Surfaces

| Surface | Source app | Host | Role | DB access | Public? |
| --- | --- | --- | --- | --- | --- |
| `web` | `apps/web` (`@runsheet/web`) | **Cloudflare Pages** (static, prerendered) | Marketing site on the apex domain — SEO/SEA/GEO, landing/content. | No | Yes (indexable on prd) |
| `dashboard` | `apps/dashboard` (`@runsheet/dashboard`) | **Cloudflare Pages** (static SPA) | Authenticated app on `app.`; talks to `api`. | No | Yes (`noindex`) |
| `api` | `apps/api` (`@runsheet/api`) | **Cloud Run** | Fastify + GraphQL. Owns DB access, auth, integrations, internal endpoints, job publishing. | **Yes** (Cloud SQL, private IP) | Yes (behind Cloudflare, `api.`) |
| `worker` | `apps/worker` (`@runsheet/worker`) | **Cloud Run** | Background work: email, outbox drains, domain-event relay, async jobs. | **Yes** (Cloud SQL, private IP) | No (Pub/Sub push + health probes only) |

**Decided invariants:**

- The frontends are **static** — `web` is prerendered to HTML at build, `dashboard` is a client SPA. Neither connects
  to Postgres, and neither runs on Cloud Run.
- The `dashboard` resolves workspace slugs and renders not-found **client-side** against `api` (route loaders) — there
  is no SSR slug-resolution service. The marketing site renders with **no** API call.
- `api` owns all DB access. `worker` is driven asynchronously and returns `2xx` on success. A production system is
  **not** complete with `api` alone — email, outbox dispatch, over-limit reconciliation, and the domain-event relay all
  live in `worker` (see [`docs/dev/async-jobs-and-events.md`](../../docs/dev/async-jobs-and-events.md) and the
  API/worker coupling guidance in [operations.md](operations.md)).

## 2. Target topology

```mermaid
flowchart TB
  user([Public traffic])
  subgraph cf[Cloudflare]
    dns[DNS + proxy]
    cdn[CDN / cache / WAF]
    subgraph pages[Cloudflare Pages]
      web[web — marketing, static]
      dash[dashboard — SPA, static]
    end
    r2[(R2 — EU object storage)]
  end
  subgraph gcp[GCP — europe-west4]
    subgraph run[Cloud Run]
      api[api — Fastify/GraphQL]
      worker[worker — async]
    end
    sql[(Cloud SQL Postgres — private IP)]
    ps[[Pub/Sub topics]]
    sm[(Secret Manager)]
  end

  user --> dns --> cdn
  cdn --> web
  cdn --> dash
  cdn --> api
  dash -->|GraphQL / REST| api
  api --> sql
  api -->|publish jobs/events| ps
  ps -->|push| worker
  worker --> sql
  api --> r2
  worker --> r2
  api --> sm
  worker --> sm
```

> **Async messaging:** `api` publishes through `@runsheet/pubsub` and a Pub/Sub **push** subscription calls `worker`;
> `worker` also runs always-on Postgres-backed relay/outbox loops. Migrating those loops to push + Cloud Scheduler is
> directional and non-urgent — see [pubsub-worker.md](pubsub-worker.md) and
> [ADR 0008](../adr/0008-adopt-pubsub-push-as-async-target.md).

## 3. Request flows

- **Marketing (`web`)** — fully static. Cloudflare serves prerendered HTML from the Pages project; no origin compute and
  no API call for page render. The contact form posts to `api` client-side after hydration.
- **Dashboard (`dashboard`)** — static SPA shell from Pages; the client calls `api` (GraphQL + cookie auth refresh).
  Unknown workspace slugs resolve to a client-side not-found. (The earlier SSR-on-Cloud-Run render flow is superseded by
  [ADR 0010](../adr/0010-separate-marketing-and-dashboard.md).)

## 4. Portability boundaries (Decided)

Keep clean seams so the system can move later without a rewrite:

- **Compute (api/worker):** plain Docker images (no Cloud Run-only assumptions beyond env + port + Pub/Sub push HTTP).
- **Frontends:** static output — any static host/CDN can serve `web` and `dashboard` (today Cloudflare Pages).
- **Database:** standard Postgres via `DATABASE_URL` (Drizzle + `postgres-js`).
- **Object storage:** S3-compatible `StorageProvider` (already in `apps/api`), pointed at R2 via `S3_*` / `R2_*` env vars.
- **Messaging:** the provider-agnostic `@runsheet/pubsub` seam — a `PubSubPublisher` interface plus provider adapters, so the GCP provider can be swapped (AWS/NATS/etc.) without touching app code.

## 5. Hard constraints (Decided)

- No GKE/Kubernetes — Cloud Run only, for `api`/`worker`.
- No Redis until a real need appears.
- No self-hosted Postgres initially (Cloud SQL).
- Avoid Cloud NAT, GCP Load Balancer, and the Serverless VPC Access connector unless a concrete need forces them.
- Cloudflare sits in front of all public traffic; the frontends are static on Cloudflare Pages.
- Keep costs low; use existing GCP credits now but **do not depend on future credits**.
