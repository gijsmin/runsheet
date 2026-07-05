# Domains

The domain/zone is an environment-specific Terraform variable; DNS is managed in the `cloudflare-dns` stack
(`infra/tofu/envs/<env>/cloudflare/dns`).

| Surface | prd | dev |
| --- | --- | --- |
| Marketing (`apps/web`) | `runsheet.events` | `dev.runsheet.events` |
| Dashboard (`apps/dashboard`) | `app.runsheet.events` | `app.dev.runsheet.events` |
| API (VM) | `api.runsheet.events` | `api.dev.runsheet.events` |
| `www` | 301 → apex | 301 → apex |

`api.<domain>` is a **DNS-only A record** to the VM's GCP static IP (it is not a Pages domain). Detail:
[cloudflare-pages.md](../../infra/docs/cloudflare-pages.md) and [`infra/README.md`](../../infra/README.md).
Decision: [ADR 0010](../../infra/adr/0010-separate-marketing-and-dashboard.md).
