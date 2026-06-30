# Dev environment

The dev environment's live infrastructure is **Cloudflare only** — the Pages
projects (web / dashboard / external), the DNS records on `dev.runsheet.events`,
and the R2 bucket. The application runtime (api + worker) runs on the self-hosted
VM via Kamal ([ADR 0013](../../adr/0013-self-hosted-vm-ansible-kamal.md)); the
legacy GCP runtime (Cloud Run, Cloud SQL, Pub/Sub, VPC, Secret Manager) has been
retired.

## Stacks

| Stack | Manages |
| --- | --- |
| `cloudflare-pages-web` | `runsheet-web-dev` Pages project |
| `cloudflare-pages-dashboard` | `runsheet-dashboard-dev` Pages project |
| `cloudflare-pages-external` | `runsheet-external-dev` Pages project |
| `cloudflare-dns` | DNS records on `dev.runsheet.events` (depends on the Pages stacks) |
| `cloudflare-r2` | the `runsheet-dev` R2 bucket + custom domain |

## Inputs (`env.hcl`)

| Local | Meaning |
| --- | --- |
| `cloudflare_account_id` / `cloudflare_zone_id` | Cloudflare account + zone |
| `domain` | `dev.runsheet.events` |
| `web_pages_project_name` / `dashboard_pages_project_name` / `external_pages_project_name` | Pages project names |

## State

Remote state lives in Cloudflare R2 (S3-compatible), one object per stack — see
[`root.hcl`](../root.hcl). Export an R2 S3 API token as `AWS_ACCESS_KEY_ID` /
`AWS_SECRET_ACCESS_KEY` and set `CLOUDFLARE_API_TOKEN` before running Terragrunt:

```sh
cd infra/live/dev/cloudflare-r2   # or any stack (apply pages-* before cloudflare-dns)
terragrunt plan
terragrunt apply
```
