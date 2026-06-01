# Domains

The domain/zone is an environment-specific Terraform variable; DNS is managed in the `cloudflare-dns` stack
(`infra/live/<env>/cloudflare-dns`).

| Surface | prd | dev |
| --- | --- | --- |
| Marketing (`apps/web`) | `runsheet.events` | `dev.runsheet.events` |
| Dashboard (`apps/dashboard`) | `app.runsheet.events` | `app.dev.runsheet.events` |
| API (Cloud Run) | `api.runsheet.events` | `api.dev.runsheet.events` |
| `www` | 301 → apex | 301 → apex |

`api.<domain>` is added later by the Cloud Run `api` stack (it is not a Pages domain). Detail:
[networking.md](../../infra/docs/networking.md) §6 and [cloudflare-pages.md](../../infra/docs/cloudflare-pages.md).
Decision: [ADR 0010](../../infra/adr/0010-separate-marketing-and-dashboard.md).
