# Cloudflare Pages (marketing + dashboard)

Two **direct-upload** Pages projects front the public surface; `api` + `worker` stay on Cloud Run
([ADR 0010](../adr/0010-separate-marketing-and-dashboard.md)). Cloudflare **DNS, R2, and both Pages projects + custom
domains** are managed in Terraform (Option A) under `infra/live/<env>/cloudflare-*`.

## 1. Projects (Decided)

| App | Pages project (dev / prd) | Custom domain (dev / prd) |
| --- | --- | --- |
| `apps/web` (marketing) | `runsheet-web-dev` / `runsheet-web-prd` | `dev.runsheet.events` / `runsheet.events` |
| `apps/dashboard` (app) | `runsheet-dashboard-dev` / `runsheet-dashboard-prd` | `app.dev.runsheet.events` / `app.runsheet.events` |

Both are **direct upload** (no git integration, no Pages-side build config): CI builds with Turbo/Vite and uploads the
static output. Terraform owns the `cloudflare_pages_project` + `cloudflare_pages_domain`; the proxied CNAME to the
project's `*.pages.dev` lives in the `cloudflare-dns` stack.

## 2. Deploy via wrangler in CI (Decided)

[`deploy-web.yml`](../../.github/workflows/deploy-web.yml) and
[`deploy-dashboard.yml`](../../.github/workflows/deploy-dashboard.yml):

- **Trigger:** push to `main` → **prd**; manual dispatch with an `environment` input → **dev**.
- **Build:** `pnpm --filter @runsheet/web build` (static prerender → `apps/web/dist/client`) /
  `pnpm --filter @runsheet/dashboard exec vite build` (→ `apps/dashboard/dist`).
- **Deploy:** `wrangler pages deploy <dir> --project-name=<env project> --branch=main`.
- The wrangler `--project-name` **must equal** the Terraform `project_name`.

Required CI values: `CLOUDFLARE_API_TOKEN` (secret) + `CLOUDFLARE_ACCOUNT_ID`. See [ci-cd.md](ci-cd.md).

## 3. Environment-specific build config (Decided + caveat)

Public client config is **baked into the bundle at build time**, so each Pages build is environment-specific:

- **web:** `PUBLIC_SITE_ENV`, `PUBLIC_SITE_URL`, `PUBLIC_APP_URL`, `PUBLIC_API_URL`, `PUBLIC_GTM_ID`.
  `PUBLIC_SITE_ENV` labels the deployment environment for non-SEO diagnostics; indexability is controlled by route
  metadata and emitted Pages assets. `PUBLIC_GTM_ID` enables consent-gated Google Tag Manager on the marketing site.
- **dashboard:** `VITE_API_URL` (dev → `https://api.dev.runsheet.events`, prd → `https://api.runsheet.events`).

Never put secrets behind `PUBLIC_*` / `VITE_*` — anything in the bundle is public.

## 4. DNS & custom domains (Decided)

`cloudflare_pages_domain` attaches the hostname; the proxied CNAME (apex / `app` / `www`) is created by the
`cloudflare-dns` stack pointing at the project's `*.pages.dev` subdomain. `www` 301-redirects to the apex. The
`api.<domain>` record is **not** a Pages domain — it is the Cloud Run `api` custom domain, added later. Full table:
[networking.md](networking.md) §6.

## 5. Caching & headers (Decided)

Each app emits a `_headers` file in its output:

- **web** — security headers + immutable caching for `/assets/*`; route metadata controls robots behavior, and
  `apps/web/scripts/emit-pages-assets.mjs` emits `robots.txt`, `_headers`, and `_redirects`.
- **dashboard** — `X-Robots-Tag: noindex, nofollow` (authenticated app), immutable `/assets/*`, plus a `_redirects` SPA
  fallback (`/* /index.html 200`).

Marketing HTML is fully static and safe to cache at the edge; never blanket-cache the dashboard.

## 6. Rollback (Decided)

Cloudflare Pages keeps deployment history per project. Roll back by promoting a previous deployment (Cloudflare
dashboard or `wrangler pages deployment`); no image digest is involved.
