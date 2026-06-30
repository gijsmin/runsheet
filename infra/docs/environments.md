# Environments

Two environments: **`dev`** and **`prd`** ([ADR 0011](../adr/0011-keep-dev-prd-environment-naming.md)). Each is a hard
isolation boundary — a **separate self-hosted VM** plus its own Cloudflare Pages projects and its own encrypted secrets.
This doc is about the environment model and how code moves between them.

> **No more `shared` GCP project.** The GCP-specific shared resources — Artifact Registry, the GCS Terraform state
> bucket, GitHub OIDC/WIF, and the SOPS KMS key — were removed with the rest of GCP in PR #38. Today the cross-env
> pieces are the **GHCR** registry (`ghcr.io/gijsmin/runsheet-*`) and a single **Cloudflare** account/zone
> (`runsheet.events`); Terraform/OpenTofu state lives in **Cloudflare R2** (see
> [terraform-terragrunt.md](terraform-terragrunt.md)).

`dev` here is **not** a developer's local machine — it is the shared **cloud integration/test** environment. Local
development runs locally (local Postgres + in-memory pub/sub) and is separate from any shared environment
([ADR 0011](../adr/0011-keep-dev-prd-environment-naming.md)).

## 1. Environments at a glance

| Environment | Host | Purpose | Deploy trigger | Approval |
| --- | --- | --- | --- | --- |
| `dev` | `run-dev` EC2 VM + Cloudflare Pages (`*-dev`) | Integration + internal testing | Auto on push to `main` (path-filtered) | None |
| `prd` | prd EC2 VM + Cloudflare Pages (`*-prd`) | Customer-facing | Manual `workflow_dispatch` from `main`, by Git SHA | **Required** (`prd` GitHub Environment) |

`dev` and `prd` are **separate VMs with identical Ansible/Kamal config** — only the host inventory and secrets differ
([ADR 0013](../adr/0013-self-hosted-vm-ansible-kamal.md)).

> **Prd is approval-gated, not automatic.** A production deploy is a manual `workflow_dispatch` from `main` that **must
> pause before any prd deploy or migration step** behind **GitHub Environment approval**. No prd Kamal deploy or
> database migration happens without approval.

## 2. Image promotion (Decided)

CI builds the backend images once and tags them by **immutable Git SHA** in GHCR
(`ghcr.io/gijsmin/runsheet-{api,worker,migrator}:<git-sha>`). The **same SHA-tagged image** is deployed to dev and then,
after approval, to prd — we do **not** rebuild for prd, and we **never** deploy `latest`
([ADR 0016](../adr/0016-sops-age-ghcr-kamal-by-sha.md)).

```mermaid
flowchart LR
  pr[Feature PR] --> main[Merge to main]
  main --> build[CI builds GHCR image\ntagged by Git SHA]
  build --> devdeploy[Auto-deploy dev VM\npath-filtered, by SHA]
  main --> dispatch[Manual workflow_dispatch]
  dispatch --> approve{prd Environment approval}
  approve -->|approved| prddeploy[Deploy same SHA to prd VM]
```

Push to `main` is **path-filtered**: `apps/api/**` deploys **api only**, `apps/worker/**` deploys **worker only**, and
`packages/**` deploys **both**. Migrations are explicit and **separate** from app deploys (a dedicated SHA-tagged
migrator image; manual, and prd approval-gated). The static frontends deploy via their own Cloudflare Pages workflows.
See [`infra/README.md`](../README.md).

## 3. Config per environment (Decided)

- **Non-secret config** (VM size, instance settings, Kamal/proxy config, Cloudflare account/zone/domain, Pages project
  names) lives in version control per environment: the host descriptors [`infra/hosts/<env>.yml`](../hosts), the Ansible
  inventory/roles, the Kamal deploy configs (`infra/kamal/*/config/deploy.<env>.yml`), and the Cloudflare stack inputs
  `infra/live/<env>/env.hcl` (the Cloudflare account/zone IDs there are **not** secrets).
- **Secret values** never live in version control as plaintext. They are **SOPS + age** dotenv files under
  `infra/secrets/<env>/*.env.enc`, decrypted at deploy time (CI uses the `SOPS_AGE_KEY` secret). See
  [`infra/secrets/README.md`](../secrets/README.md) and [ADR 0016](../adr/0016-sops-age-ghcr-kamal-by-sha.md).

## 4. What differs between dev and prd

| Dimension | dev | prd |
| --- | --- | --- |
| VM instance | `t3a.medium` (2 vCPU / 4 GB) | `t3a.large` (2 vCPU / 8 GB) |
| Postgres backups | pgBackRest **local** stanza | pgBackRest **off-box (S3/R2) + tested restore required before prod** |
| Approval to deploy | none | required (`prd` GitHub Environment) |
| Deploy trigger | auto on push to `main` | manual `workflow_dispatch` |
| Secrets | `infra/secrets/dev/` | `infra/secrets/prd/` |
| Cloudflare Pages | `runsheet-{web,dashboard,external}-dev` on `dev.runsheet.events` | `runsheet-{web,dashboard,external}-prd` on `runsheet.events` |

Full VM sizing and the AWS operator setup live in [`infra/README.md`](../README.md).

## 5. Deferred

- A `staging` environment. Not needed for beta; dev plus prd-with-approval is enough. Revisit if pre-prd verification
  becomes a bottleneck.
- Per-customer / per-region isolation. Out of scope until customer requirements demand it.

## API custom domain

The API is reachable at `api.<domain>` (`api.dev.runsheet.events`, `api.runsheet.events`) via a **DNS-only (grey-cloud)
A record** pointing at the VM's **Elastic IP**; `kamal-proxy` on the VM terminates TLS with a Let's Encrypt
(HTTP-01) certificate. The Pages apps read `VITE_API_URL=https://api.<domain>`. DNS-only is intentional — it keeps
Let's Encrypt working and avoids Cloudflare's ~100s proxy timeout cutting SSE, at the cost of exposing the origin IP.
See [`infra/README.md`](../README.md) for the full tradeoff and the steps to move behind Cloudflare's proxy later.
