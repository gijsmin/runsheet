# 0010. Separate marketing and dashboard; both on Cloudflare Pages

## Status

Accepted — 2026-05-29

> Amends [ADR 0002](0002-use-cloud-run-not-kubernetes.md) — `web`/`dashboard` are no longer Cloud Run services — and
> supersedes [ADR 0009](0009-ssr-web-on-cloud-run.md) — no SSR `web` on Cloud Run. Prd domain is `runsheet.events`; dev
> domain is `dev.runsheet.events`.

## Context

The public surface has two jobs with different needs:

- **Marketing** — an SEO/SEA/GEO-optimized site on the root domain that drives acquisition; needs maximum
  static/prerender flexibility and room to scale content (landing, feature, comparison, pricing, blog, changelog).
- **Dashboard** — the authenticated app, optimized for signed-in UX.

ADR 0009 proposed a single SSR `web` Cloud Run service for both server-rendered public pages and slug resolution. In
practice the two surfaces have different release cadences, caching profiles, security boundaries, and audiences, and an
always-on SSR service adds cost and ops for little gain at our scale. Cloudflare Pages gives static/edge hosting with
scale-to-zero cost, a global CDN, and a clean separation from the GCP runtime.

## Decision

- Split the frontend into **two apps**: `apps/web` (marketing, root domain) and `apps/dashboard` (app, `app.` subdomain).
- Deploy **both as Cloudflare Pages** projects (direct upload via `wrangler` in CI). Neither is an SSR Cloud Run
  service. `apps/web` is statically **prerendered** (TanStack Start static output); `apps/dashboard` is a static SPA.
- **Only `api` and `worker` run on Cloud Run.** Cloud SQL (api-owned), Pub/Sub, Secret Manager, and Artifact Registry
  stay on GCP; Cloudflare provides DNS/CDN/WAF and R2 (EU) object storage.
- **Domains:** marketing on the apex (`runsheet.events` prd / `dev.runsheet.events` dev), dashboard on `app.`, api on `api.`
  (Cloud Run custom domain, added later). `www` 301-redirects to the apex.
- Server-side workspace-slug resolution and real 404s (the original 0009 driver) are handled within the dashboard app
  against `api` (route loaders), not a dedicated SSR service.
- **Cloudflare is managed in Terraform** (Option A): DNS records, the R2 bucket, and both Pages projects + custom
  domains, per environment. See [cloudflare-pages.md](../docs/cloudflare-pages.md).

## Consequences

- Two frontend apps to maintain; a shared UI package (`@runsheet/ui`) is the seam that keeps them from diverging.
- Separate CI/CD deploy paths (two `wrangler` uploads) for the frontends; `api`/`worker` keep their Cloud Run pipeline.
- Sharper caching and security boundaries: marketing is fully static/cacheable and indexable on prd; the dashboard is
  never blanket-cached and is `noindex`.
- The root domain is owned by marketing for acquisition; the app gets its own subdomain.
- Cloud Run footprint shrinks to two services (`api`, `worker`) — no always-on `web` instance.
- The dev marketing site (`dev.runsheet.events`) must be non-indexable to avoid duplicate-content dilution; indexability is
  environment-gated at build time (`PUBLIC_SITE_ENV`).

## Alternatives considered

- **Single SSR `web` on Cloud Run (ADR 0009)** — superseded: couples two audiences, keeps a paid always-on instance,
  and gives weaker edge caching than Pages.
- **One combined app for marketing + dashboard** — rejected: conflicting caching/security and release cadence, and
  weaker SEO control on the root domain.
- **Cloudflare Pages git-integration builds** — rejected in favor of direct upload so the existing GitHub Actions +
  Turbo pipeline stays the single source of build truth.
- **Marketing as a client-only SPA** — rejected: poor SEO (empty initial HTML); prerendering to static HTML per route
  is required.
