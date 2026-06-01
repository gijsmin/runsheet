# Hosting

The 10,000-ft view. Canonical detail lives in [`infra/docs/`](../../infra/docs) and the ADRs in
[`infra/adr/`](../../infra/adr) — this page just maps the pieces.

- **Marketing (`apps/web`)** and **dashboard (`apps/dashboard`)** → **Cloudflare Pages** (static; `web` is prerendered).
- **`api` + `worker`** → **GCP Cloud Run**.
- **Postgres** → Cloud SQL (api-owned, private IP). **Async** → Pub/Sub (via `@runsheet/pubsub`).
- **Secrets** → GCP Secret Manager (SOPS-encrypted in git). **Object storage** → Cloudflare R2 (EU).
- **Edge** → Cloudflare DNS / CDN / WAF in front of everything.

See [ADR 0010](../../infra/adr/0010-separate-marketing-and-dashboard.md) (marketing/dashboard split),
[ADR 0001](../../infra/adr/0001-use-gcp-cloudflare.md) (GCP + Cloudflare),
[overview.md](../../infra/docs/overview.md) (topology), and
[cloudflare-pages.md](../../infra/docs/cloudflare-pages.md).
