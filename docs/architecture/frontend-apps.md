# Frontend apps

Two separate frontends, one shared design system.

- **`apps/web` — marketing.** TanStack Start, statically **prerendered** to HTML per route, on Cloudflare Pages (root
  domain). Optimized for SEO/SEA/GEO and content scaling (landing, feature, pricing, blog, changelog). Renders with no
  API call; the contact form posts to `api` client-side.
- **`apps/dashboard` — app.** Vite + React + TanStack Router SPA on Cloudflare Pages (`app.` subdomain). Talks to `api`
  (GraphQL + cookie auth); resolves slugs and 404s client-side. `noindex`.

They are kept separate for SEO control, independent release cadence, and distinct caching/security boundaries. The
shared **`@runsheet/ui`** package is the seam that prevents divergence.

Decision: [ADR 0010](../../infra/adr/0010-separate-marketing-and-dashboard.md). Deploy detail:
[cloudflare-pages.md](../../infra/docs/cloudflare-pages.md).
