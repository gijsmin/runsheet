# Networking

Cloudflare in front of everything; **`api` is the only public Cloud Run origin**; the frontends (`web`, `dashboard`)
are static Cloudflare Pages; Cloud SQL on private IP. Keep it minimal — no Load Balancer, no Cloud NAT, no Serverless
VPC Access connector unless a concrete need forces it.

> **Updated by [ADR 0010](../adr/0010-separate-marketing-and-dashboard.md):** `web` and `dashboard` are Cloudflare
> Pages (static), not Cloud Run. The origin-header / VPC guidance below now concerns **`api`** (and `worker`) only.

## 1. Public ingress (Decided)

```
Public (marketing / app) → Cloudflare Pages (static)             # web (apex), dashboard (app.)
Public (API)             → Cloudflare (DNS/CDN/WAF) → Cloud Run   # api (api.)
```

- **Cloudflare** owns DNS, TLS termination at the edge, CDN/caching, and WAF for all surfaces.
- **`web` / `dashboard`** are served directly by Cloudflare Pages — there is no GCP origin for them.
- **`api`** is a Cloud Run service mapped to a custom domain fronted by Cloudflare.
- `worker` is **not** publicly exposed — it is invoked by Pub/Sub push and serves health probes only.

## 2. Ingress limitation — read this before assuming "Cloudflare-only" (Decided to accept initially)

Putting Cloudflare in front via DNS/proxy does **not**, by itself, guarantee traffic can only enter through Cloudflare.
A Cloud Run service with public ingress generally remains reachable at its default `*.run.app` URL, bypassing Cloudflare
(and its WAF/cache). Closing that gap fully requires extra controls we are deferring.

**Pragmatic initial control (Tentative):**

- Cloudflare forwards a secret **origin header** (e.g. an `X-Origin-Token` from Secret Manager) on every proxied request.
- `api` rejects requests missing/incorrect that header with `403`, **except** health checks and internal endpoints
  (which have their own auth — see [internal-api-and-ssr.md](internal-api-and-ssr.md)). The frontends never reach a GCP
  origin (they are static Pages), so the origin-header check applies to `api` only.
- This is application-level origin protection. It is **not** airtight (a leaked header value defeats it) but raises the
  bar cheaply and is portable across hosts.

```mermaid
flowchart LR
  good[Via Cloudflare] -->|X-Origin-Token: ✓| svc[api]
  bad[Direct to run.app] -->|header missing| svc
  svc -->|valid token| ok[200]
  svc -->|missing/invalid| deny[403]
  svc -->|/healthz, /internal/*| exempt[handled by own auth]
```

> **Exemptions are not a backdoor.** Endpoints exempt from the origin header keep their own protection:
> - **Health endpoints** are unauthenticated but must return **minimal, non-sensitive** information only.
> - **Internal endpoints (`/internal/*`) are _not_ protected by the Cloudflare origin header** — they must keep their own
>   auth (e.g. `X-Internal-Token`, see [internal-api-and-ssr.md](internal-api-and-ssr.md)). Never make `/internal/*`
>   public just because it is exempt from the origin header.

**Deferred hardening options** (adopt when warranted, e.g. before serious paid events):

- Restrict Cloud Run ingress to "internal + load balancing" and front it with an **External HTTPS Load Balancer** whose
  backend allowlists Cloudflare IP ranges (optionally **Cloud Armor** for WAF/allowlist). This is the robust answer but
  adds an LB and cost — explicitly out of scope for beta (see [ADR 0001](../adr/0001-use-gcp-cloudflare.md)).
- Disable the default `run.app` URL if/when the platform supports it for our setup.

## 3. Private data path (Decided)

- **Cloud SQL uses private IP, no public IP** where practical.
- A **VPC** with **private service access** hosts the Cloud SQL private connection.
- Cloud Run reaches the VPC via **Direct VPC egress** (preferred) rather than a Serverless VPC Access connector. Direct
  egress avoids the connector's always-on cost and management.
- **Use Direct VPC egress with "private ranges only".** Route only private-IP (RFC 1918) traffic — Cloud SQL — through
  the VPC, and let ordinary **public egress (Stripe, email provider, R2) go out normally**. **Do not route all egress
  through the VPC** unless Cloud NAT or another explicit egress design is introduced: sending all traffic through the VPC
  without a NAT can break public outbound calls.
- **Only `api` and `worker`** get VPC egress + Cloud SQL access. The frontends (`web`, `dashboard`) are static
  Cloudflare Pages — **no DB path, no VPC**.

```mermaid
flowchart TB
  subgraph vpc[VPC - europe-west4]
    psa[Private Service Access range]
    sql[(Cloud SQL - private IP)]
  end
  api[api Cloud Run] -->|Direct VPC egress| psa --> sql
  worker[worker Cloud Run] -->|Direct VPC egress| psa --> sql
  pages[web + dashboard — Cloudflare Pages] -. no GCP origin, no DB .-> x((✗))
```

## 4. Egress to external services (Tentative)

`api`/`worker` reach external services (R2, email provider, Stripe) over the public internet. **Avoid Cloud NAT**
initially — Direct VPC egress can still allow public egress without a NAT for our usage. Only introduce Cloud NAT if we
later require **static egress IPs** (e.g. a provider IP allowlist).

## 5. Cloudflare caching rules (Decided, see also [internal-api-and-ssr.md](internal-api-and-ssr.md))

- Cache **static assets aggressively** (hashed bundles, images).
- **Never blanket-cache authenticated HTML** at Cloudflare.
- The marketing site is fully static and safe to cache aggressively at the edge. The dashboard and API are **not**
  blanket-cached; any slug-resolution caching lives **inside `api`** (or the dashboard client), not at the edge.

## 6. DNS (per environment, Terraform-managed)

Cloudflare DNS, R2, and the Pages projects + custom domains are managed in Terraform (Option A) — see
[cloudflare-pages.md](cloudflare-pages.md) and `infra/live/<env>/cloudflare-*`.

**prd (`runsheet.events`)**

| Record | Type | Target | Proxied |
| --- | --- | --- | --- |
| `runsheet.events` | CNAME | `runsheet-web-prd.pages.dev` (marketing) | ✅ |
| `app.runsheet.events` | CNAME | `runsheet-dashboard-prd.pages.dev` | ✅ |
| `www.runsheet.events` | CNAME | web Pages (301 → apex via redirect rule) | ✅ |
| `api.runsheet.events` | — | `api` Cloud Run custom domain — **added later** by the cloud-run-api stack | ✅ |

**dev (`dev.runsheet.events`)** — identical shape against `dev.runsheet.events` and the `runsheet-*-dev` projects.

`worker` has no public DNS record. `api.<domain>` is intentionally **not** created until the Cloud Run `api` origin
exists.
