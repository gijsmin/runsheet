# Internal API & SSR Web

How the SSR `web` service talks to `api` server-side, and the contract that lets `web` return real 404s for invalid
workspace slugs.

> **Status: superseded by [ADR 0010](../adr/0010-separate-marketing-and-dashboard.md).** There is no SSR `web` Cloud
> Run service. The marketing site (`apps/web`) is static Cloudflare Pages, and the dashboard (`apps/dashboard`) is a
> client SPA that resolves slugs via a GraphQL `workspaceBySlug` query in client route loaders and renders a
> **client-side** not-found. The internal resolve endpoint described below was never built and is **not** planned; the
> contract is retained for historical context only.

## 1. Why `web` calls `api` (Decided)

`web` must not connect to Postgres. To render a workspace page (and to 404 correctly on an unknown slug) it asks `api`
over a server-side internal call **before** rendering.

```mermaid
sequenceDiagram
  participant W as web (SSR)
  participant A as api
  W->>A: GET /internal/workspaces/:slug/resolve
  Note right of W: X-Internal-Token header
  A-->>W: 200 {exists:true, workspaceId, canonicalSlug}
  A-->>W: 200 {exists:false}
  W->>W: render page OR return real 404
```

## 2. Endpoint contract (Decided shape — to be built)

`GET /internal/workspaces/:slug/resolve`

```jsonc
// exists
{ "exists": true, "workspaceId": 123, "canonicalSlug": "random-workspace" }
// missing
{ "exists": false }
```

- Returns `200` in both cases (existence is in the body, not the status) so a missing slug isn't confused with an
  internal error. `web` maps `{exists:false}` to a **real server-side 404**.
- Like the existing internal-email route, it lives under `/internal/*` and is not part of the public GraphQL surface.

## 3. Internal auth (Decided now, Tentative later)

- **Now:** a simple **`X-Internal-Token`** header, value from Secret Manager (`INTERNAL_API_TOKEN`). Precedent already in
  the repo: `GET /internal/email/health` is guarded by `MAIL_INTERNAL_HMAC_SECRET`. A shared token is portable across
  hosts and easy to reason about.
- **Later (optional):** Cloud Run **service-to-service IAM** auth (ID tokens). More GCP-native, less portable.
- **Later (optional):** split `api-public` and `api-internal` Cloud Run services if route-level auth gets awkward. See
  [open-questions.md](open-questions.md).

This is distinct from the Cloudflare **origin-header** control in [networking.md](networking.md): the origin header
gates *public* ingress; `X-Internal-Token` authenticates *internal service-to-service* calls. **`/internal/*` is exempt
from the origin header, so it must rely on its own auth** — never expose an internal endpoint publicly just because it is
origin-header-exempt. Any unauthenticated health endpoint must return minimal, non-sensitive information only.

## 4. Caching (Decided)

Cache slug resolution inside `web`/`api`, **not** at the Cloudflare edge:

| Result | TTL | Rationale |
| --- | --- | --- |
| Positive (`exists:true`) | **30–300s** | Slugs are stable; short TTL bounds staleness on rename/deactivate. |
| Negative (`exists:false`) | **10–60s** | Shorter so a newly created workspace appears quickly. |

Edge rules (also in [networking.md](networking.md)): **never blanket-cache authenticated HTML** at Cloudflare; cache
**static assets aggressively**.

## 5. SSR 404 behavior (Decided)

- An invalid workspace slug returns a **real `404` HTTP status** from `web` (server-rendered), not a `200` with a
  client-painted not-found.
- This is a primary acceptance criterion of the SSR migration (Phase 7 in [implementation-roadmap.md](implementation-roadmap.md)).
