# Overview — Architecture

The runtime for Runsheet: **`api` and `worker` run as Docker containers on a single self-hosted VM** (AWS EC2,
Ubuntu 24.04), provisioned with **Ansible** and deployed with **Kamal** over SSH, backed by **native PostgreSQL 18** on
the same box, with async work delivered through **Valkey** (Streams + Pub/Sub) and objects stored in **Cloudflare R2**.
Secrets are SOPS + age dotenv files; images come from GHCR, deployed by immutable Git SHA. The **three frontends**
(`web` marketing, `dashboard`, `external`) are **static Cloudflare Pages** sites — not on the VM.

> **This replaces the previous GCP target** (Cloud Run + Cloud SQL + Pub/Sub + Secret Manager). The backend moved to a
> self-hosted VM ([ADR 0013](../adr/0013-self-hosted-vm-ansible-kamal.md)) with native Postgres + Valkey
> ([ADR 0014](../adr/0014-native-postgres-and-valkey-on-vm.md)), Valkey messaging
> ([ADR 0015](../adr/0015-valkey-messaging.md)), and SOPS-age + GHCR + Kamal deploys
> ([ADR 0016](../adr/0016-sops-age-ghcr-kamal-by-sha.md)). The GCP / OpenTofu stack was removed in PR #38; the only
> remaining IaC is the Cloudflare stacks (see [terraform-terragrunt.md](terraform-terragrunt.md)). The static frontends
> stay on Cloudflare Pages ([ADR 0010](../adr/0010-separate-marketing-and-dashboard.md)).

The operational entry point — VM sizing, AWS setup, and the deploy / rollback / migrate / backup commands — is
[`infra/README.md`](../README.md). This doc is the architecture overview: surfaces, topology, request flows, and the
portability seams that keep the system movable.

## 1. Surfaces

| Surface | Source app | Host | Role | DB access | Public? |
| --- | --- | --- | --- | --- | --- |
| `web` | `apps/web` (`@runsheet/web`) | **Cloudflare Pages** (static, prerendered) | Marketing site on the apex domain — SEO/SEA/GEO, landing/content. | No | Yes (indexable on prd) |
| `dashboard` | `apps/dashboard` (`@runsheet/dashboard`) | **Cloudflare Pages** (static SPA) | Authenticated app on `app.`; talks to `api`. | No | Yes (`noindex`) |
| `external` | `apps/external` (`@runsheet/external`) | **Cloudflare Pages** (static SPA) | Public attendee surface on `external.` (e.g. briefing access by key); talks to `api`. | No | Yes (`noindex`) |
| `api` | `apps/api` (`@runsheet/api`) | **EC2 VM** — Docker via Kamal, behind `kamal-proxy` | Fastify + GraphQL. Owns DB access, auth, integrations, internal endpoints, job publishing. | **Yes** (native Postgres on the VM, loopback) | Yes (`api.`, DNS-only A record to the VM) |
| `worker` | `apps/worker` (`@runsheet/worker`) | **EC2 VM** — Docker via Kamal, single instance | Background work: email, outbox drains, domain-event relay, async jobs. | **Yes** (native Postgres on the VM, loopback) | No (Valkey stream consumer + health probe only) |

**Decided invariants:**

- The frontends are **static** — `web` is prerendered to HTML at build; `dashboard` and `external` are client SPAs.
  None connect to Postgres, and none run on the VM.
- The `dashboard` resolves workspace slugs and renders not-found **client-side** against `api` (route loaders) — there
  is no SSR slug-resolution service. The marketing site renders with **no** API call.
- `api` owns all DB access. `worker` is driven asynchronously off **Valkey Streams** (with the Postgres outbox as the
  source of truth) and acks on success. A production system is **not** complete with `api` alone — email, outbox
  dispatch, over-limit reconciliation, and the domain-event relay all live in `worker` (see
  [`docs/dev/async-jobs-and-events.md`](../../docs/dev/async-jobs-and-events.md)).

## 2. Topology

```mermaid
flowchart TB
  user([Public traffic])
  subgraph cf[Cloudflare]
    dns[DNS + proxy]
    cdn[CDN / cache / WAF]
    subgraph pages[Cloudflare Pages]
      web[web — marketing, static]
      dash[dashboard — SPA, static]
      ext[external — SPA, static]
    end
    r2[(R2 — EU object storage)]
  end
  subgraph vm[Self-hosted VM — AWS EC2, Ubuntu 24.04]
    proxy[kamal-proxy — TLS + health]
    api[api — Fastify/GraphQL]
    worker[worker — async, 1x]
    pg[(PostgreSQL 18 — native, loopback)]
    valkey[[Valkey — Streams + Pub/Sub]]
  end

  user --> dns --> cdn
  cdn --> web
  cdn --> dash
  cdn --> ext
  dns -->|DNS-only A record| proxy
  proxy --> api
  dash -->|GraphQL / REST| api
  ext -->|GraphQL / REST| api
  api --> pg
  worker --> pg
  api -->|publish jobs/events| valkey
  valkey -->|stream consume| worker
  api -->|realtime fan-out SSE| valkey
  api --> r2
  worker --> r2
```

> **Async messaging:** `api` publishes through `@runsheet/pubsub`; durable worker triggers go over **Valkey Streams**
> (the Postgres outbox stays the source of truth and the backstop pollers remain the recovery path), and ephemeral
> realtime fan-out to browsers (SSE) goes over **Valkey Pub/Sub** ([ADR 0015](../adr/0015-valkey-messaging.md)).
>
> **Secrets:** SOPS + age dotenv files under `infra/secrets/<env>/`, decrypted at deploy time into a temporary Kamal
> secrets file — there is no runtime secret-manager service ([ADR 0016](../adr/0016-sops-age-ghcr-kamal-by-sha.md)).

## 3. Request flows

- **Marketing (`web`)** — fully static. Cloudflare serves prerendered HTML from the Pages project; no origin compute and
  no API call for page render. The contact form posts to `api` client-side after hydration.
- **Dashboard (`dashboard`)** — static SPA shell from Pages; the client calls `api` (GraphQL + cookie auth refresh).
  Unknown workspace slugs resolve to a client-side not-found. (The earlier SSR-on-Cloud-Run render flow was superseded by
  [ADR 0010](../adr/0010-separate-marketing-and-dashboard.md).)
- **External (`external`)** — static SPA shell from Pages; the public attendee entry point (e.g. `/b/<key>` briefing
  access) that calls `api` for its data.
- **API (`api`)** — Cloudflare resolves `api.<domain>` to a **DNS-only (grey-cloud) A record** pointing at the VM's
  Elastic IP; `kamal-proxy` on the VM terminates TLS (Let's Encrypt) and forwards to the `api` container. DNS-only keeps
  Let's Encrypt HTTP-01 working and avoids Cloudflare's ~100s proxy timeout cutting SSE — see [`infra/README.md`](../README.md).

## 4. Portability boundaries (Decided)

Keep clean seams so the system can change host without a rewrite:

- **Compute (api/worker):** plain distroless Docker images deployed by Kamal over SSH — nothing depends on AWS beyond
  the VM itself, so moving to Hetzner/Netcup is a host-inventory change ([ADR 0013](../adr/0013-self-hosted-vm-ansible-kamal.md)).
- **Frontends:** static output — any static host/CDN can serve `web`, `dashboard`, and `external` (today Cloudflare Pages).
- **Database:** standard Postgres via `DATABASE_URL` (Drizzle + `postgres-js`).
- **Object storage:** S3-compatible `StorageProvider` (already in `apps/api`), pointed at R2 via `S3_*` / `R2_*` env vars.
- **Messaging:** the provider-agnostic `@runsheet/pubsub` seam — a `PubSubPublisher` interface plus provider adapters,
  so the transport (Valkey today) can be swapped without touching app code.

## 5. Hard constraints (Decided)

- No GKE/Kubernetes, ECS, Swarm, or PaaS — a single self-hosted VM for `api`/`worker` ([ADR 0013](../adr/0013-self-hosted-vm-ansible-kamal.md)).
- Postgres and Valkey bind to `127.0.0.1` **and the Docker bridge gateway only** — never a public interface; the
  bridged Kamal containers reach them via `host.docker.internal` ([ADR 0014](../adr/0014-native-postgres-and-valkey-on-vm.md)).
- `worker` is single-instance by design; no HA / replication for Postgres or Valkey yet.
- Cloudflare fronts all public **frontend** traffic on Cloudflare Pages. `api.*` is intentionally **DNS-only** to the
  VM — the origin IP is exposed, so security relies on the host firewall, SSH hardening, no public Postgres/Valkey, app
  auth, and rate limits.
- Deploy by immutable **Git SHA** from GHCR, never `latest` ([ADR 0016](../adr/0016-sops-age-ghcr-kamal-by-sha.md)).
- Keep costs low — a flat-rate VM; **do not** depend on cloud credits.
