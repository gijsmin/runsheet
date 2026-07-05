# Hosting

The 10,000-ft view. Canonical detail lives in [`infra/docs/`](../../infra/docs) and the ADRs in
[`infra/adr/`](../../infra/adr) — this page just maps the pieces.

- **Marketing (`apps/web`)**, **dashboard (`apps/dashboard`)**, and **external (`apps/external`)** → **Cloudflare Pages**
  (static; `web` is prerendered, the others are SPAs).
- **`api` + `worker`** → a **self-hosted GCP VM**, Docker images deployed with **Kamal**; `api` sits behind `kamal-proxy`.
- **Postgres** → **native PostgreSQL on the VM** (api-owned, loopback). **Async** → **Valkey** (Streams + Pub/Sub, via `@runsheet/pubsub`).
- **Secrets** → **SOPS + age** dotenv files, decrypted at deploy time (no runtime secret service). **Object storage** → Cloudflare R2 (EU).
- **Edge** → Cloudflare DNS / CDN / WAF in front of the Pages frontends; `api.*` is a DNS-only A record to the VM.

See [ADR 0018](../../infra/adr/0018-gcp-vm-consolidation.md) (GCP VM consolidation),
[ADR 0013](../../infra/adr/0013-self-hosted-vm-ansible-kamal.md) (self-hosted VM + Ansible + Kamal),
[ADR 0010](../../infra/adr/0010-separate-marketing-and-dashboard.md) (marketing/dashboard split),
[overview.md](../../infra/docs/overview.md) (topology), and
[cloudflare-pages.md](../../infra/docs/cloudflare-pages.md).
