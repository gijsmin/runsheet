# Cloudflare Pages (web / dashboard / external)

Three **direct-upload** Pages projects front the public surface; `api` + `worker` run on the self-hosted VM
([ADR 0013](../adr/0013-self-hosted-vm-ansible-kamal.md)), not on Pages. Cloudflare **DNS, R2, and the three Pages
projects + custom domains** are managed by OpenTofu + Terragrunt under `infra/live/<env>/cloudflare-*`
([terraform-terragrunt.md](terraform-terragrunt.md)).

## 1. Projects (Decided)

| App | Pages project (dev / prd) | Custom domain (dev / prd) |
| --- | --- | --- |
| `apps/web` (marketing) | `runsheet-web-dev` / `runsheet-web-prd` | `dev.runsheet.events` / `runsheet.events` |
| `apps/dashboard` (app) | `runsheet-dashboard-dev` / `runsheet-dashboard-prd` | `app.dev.runsheet.events` / `app.runsheet.events` |
| `apps/external` (attendee) | `runsheet-external-dev` / `runsheet-external-prd` | `external.dev.runsheet.events` / `external.runsheet.events` |

All three are **direct upload** (no git integration, no Pages-side build config): CI builds with Turbo/Vite and uploads
the static output. OpenTofu owns the `cloudflare_pages_project` + `cloudflare_pages_domain`; the proxied CNAME to the
project's `*.pages.dev` lives in the `cloudflare-dns` stack.

## 2. Deploy via wrangler in CI (Decided)

[`deploy-web.yml`](../../.github/workflows/deploy-web.yml), [`deploy-dashboard.yml`](../../.github/workflows/deploy-dashboard.yml),
and [`deploy-external.yml`](../../.github/workflows/deploy-external.yml):

- **Trigger:** push to `main` (path-filtered) → **prd**; manual `workflow_dispatch` with an `environment` input → **dev**.
- **Build:** the app's static output (`apps/web` static prerender, `apps/dashboard` / `apps/external` Vite build).
- **Deploy:** `wrangler pages deploy <dir> --project-name=<env project> --branch=main`.
- The wrangler `--project-name` **must equal** the OpenTofu `project_name`.

Required CI values: `CLOUDFLARE_API_TOKEN` (secret) + `CLOUDFLARE_ACCOUNT_ID`. See [ci-cd.md](ci-cd.md).

## 3. Environment-specific build config (Decided + caveat)

Public client config is **baked into the bundle at build time**, so each Pages build is environment-specific:

- **web:** `PUBLIC_SITE_ENV`, `PUBLIC_SITE_URL`, `PUBLIC_APP_URL`, `PUBLIC_API_URL`, `PUBLIC_GTM_ID`.
- **dashboard / external:** `VITE_API_URL` (dev → `https://api.dev.runsheet.events`, prd → `https://api.runsheet.events`).

Never put secrets behind `PUBLIC_*` / `VITE_*` — anything in the bundle is public.

## 4. DNS & custom domains (Decided)

`cloudflare_pages_domain` attaches the hostname; the proxied CNAME (apex / `app` / `external` / `www`) is created by the
`cloudflare-dns` stack pointing at the project's `*.pages.dev` subdomain. `www` 301-redirects to the apex.

The `api.<domain>` record is **not** a Pages domain — it is a **DNS-only (grey-cloud) A record** to the VM's Elastic IP,
where `kamal-proxy` terminates TLS. See [`infra/README.md`](../README.md).

## 5. Caching & headers (Decided)

Each app emits a `_headers` file in its output:

- **web** — security headers + immutable caching for `/assets/*`; route metadata controls robots behavior, and
  `apps/web/scripts/emit-pages-assets.mjs` emits `robots.txt`, `_headers`, and `_redirects`.
- **dashboard / external** — `X-Robots-Tag: noindex, nofollow` (authenticated / attendee apps), immutable `/assets/*`,
  plus a `_redirects` SPA fallback (`/* /index.html 200`).

Marketing HTML is fully static and safe to cache at the edge; never blanket-cache the dashboard or external app.

## 6. Rollback (Decided)

Cloudflare Pages keeps deployment history per project. Roll back by promoting a previous deployment (Cloudflare
dashboard or `wrangler pages deployment`); no image digest is involved.
