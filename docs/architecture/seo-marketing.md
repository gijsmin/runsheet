# SEO & marketing site

`apps/web` is the acquisition surface and is built SEO-first.

- **Static prerender per route** (real HTML, not a client shell) → fast, crawlable, indexable.
- **Per-page metadata** (title, description, canonical), **Open Graph** + **Twitter** cards, and **JSON-LD**
  (`Organization`, `WebSite`) via a reusable `buildSeo()` helper + the root route.
- **`sitemap.xml`** (build-time) and **`robots.txt`**; semantic HTML with a single `<h1>` per page.
- **Environment-gated indexability:** **prd (`runsheet.events`) is indexable**; **dev (`dev.runsheet.events`) is `noindex`**
  (robots `Disallow` + `X-Robots-Tag`) to avoid duplicate-content dilution. Controlled by `PUBLIC_SITE_ENV`.
- A single **site config** (`apps/web/src/config/site.ts`) holds brand + domain, so an env switch or rebrand is one edit.

Edge caching + headers: [cloudflare-pages.md](../../infra/docs/cloudflare-pages.md). Decision:
[ADR 0010](../../infra/adr/0010-separate-marketing-and-dashboard.md).
