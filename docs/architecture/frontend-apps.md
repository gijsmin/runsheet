# Frontend apps

Three frontends, one shared design system.

- **`apps/web` — marketing.** TanStack Start, statically **prerendered** to HTML per route, on Cloudflare Pages (root
  domain). Optimized for SEO/SEA/GEO and content scaling (landing, feature, pricing, blog, changelog). Renders with no
  API call; the contact form posts to `api` client-side.
- **`apps/dashboard` — app.** Vite + React + TanStack Router SPA on Cloudflare Pages (`app.` subdomain). Talks to `api`
  (GraphQL + cookie auth); resolves slugs and 404s client-side. `noindex`.
- **`apps/external` — public runtime.** Vite + React + TanStack Router + **TanStack Query** SPA on Cloudflare Pages
  (`external.` subdomain), **non-credentialed** (`credentials: "omit"`, no cookies). Personal-link surfaces keyed by an
  attendee access key — the attendee **briefing** (`/b/:accessKey`) today, with `/a` `/f` `/o` reserved. `noindex`,
  `no-referrer`. Its page renderer comes from `@runsheet/template-renderer/react`, shared with dashboard preview.

They are kept separate for SEO control, independent release cadence, and distinct caching/security boundaries. The
shared **`@runsheet/ui`** package (design tokens + primitives) is the seam that prevents app chrome divergence; the
resolved template model and shared React renderer live in **`@runsheet/template-renderer`** so external pages and
dashboard preview do not drift.

Decision: [ADR 0010](../../infra/adr/0010-separate-marketing-and-dashboard.md). Deploy detail:
[cloudflare-pages.md](../../infra/docs/cloudflare-pages.md).
