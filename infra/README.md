# Runsheet Infrastructure

Self-hosted VM hosting for the Runsheet backend (`apps/api` + `apps/worker`): AWS EC2 (amd64/x86_64, Ubuntu 24.04),
provisioned with **Ansible**, deployed with **Kamal** over SSH, with native **PostgreSQL 18**, **Valkey**, and
**pgBackRest** on the box. Static frontends (`web`/`dashboard`/`external`) stay on **Cloudflare Pages**. Secrets are
**SOPS + age**; images live in **GHCR**, deployed by immutable **Git SHA**.

The design is **provider-portable**: nothing depends on AWS beyond the EC2 VM. Moving to Netcup/Hetzner is a change to
`infra/hosts/<env>.yml` + the Ansible inventory — the roles and Kamal configs are unchanged.

> **Migration in progress.** This replaces the previous GCP Cloud Run / Cloud SQL / OpenTofu stack — see ADRs
> [0013](adr/0013-self-hosted-vm-ansible-kamal.md), [0014](adr/0014-native-postgres-and-valkey-on-vm.md),
> [0015](adr/0015-valkey-messaging.md), [0016](adr/0016-sops-age-ghcr-kamal-by-sha.md). The legacy GCP artifacts
> (`infra/bootstrap`, `infra/modules`, `infra/live`, `infra/docs`, the GCP workflows, and the GCP-KMS secrets) remain
> in-tree until the VM path is proven green, then are removed in one cleanup step. Do not deploy the GCP stack.

## Architecture

```
Cloudflare DNS ──▶ api.<env>.runsheet.events  (DNS-only A record ──▶ EC2 Elastic IP)
                        │
                        ▼  :443 kamal-proxy (Let's Encrypt) ──▶ api container :3000
   EC2 VM (Ubuntu 24.04, amd64)
     ├─ kamal-proxy            (80/443, public)
     ├─ api      (Docker, Kamal)   ──┐
     ├─ worker   (Docker, Kamal, 1x) ─┤ reach host services via host.docker.internal
     ├─ PostgreSQL 18 (native)   ◀────┤  (127.0.0.1 + docker bridge gw only; never public)
     └─ Valkey (Docker/systemd)  ◀────┘
Cloudflare Pages (separate): runsheet.events, app.*, external.* (+ dev.*) — built & deployed by wrangler workflows.
```

### VM sizing

| Env | Instance | vCPU / RAM | Disk | Host descriptor |
| --- | --- | --- | --- | --- |
| dev | `t3a.medium` (amd64) | 2 / 4 GB | 80 GB gp3 | [`hosts/dev.yml`](hosts/dev.yml) |
| prd | `t3a.large` (amd64) | 2 / 8 GB | 150 GB gp3 | [`hosts/prd.yml.example`](hosts/prd.yml.example) |

Images are built `linux/amd64`. Multi-arch is a future option; the current target is amd64.

### Current DEV VM (`run-dev`)

| | |
| --- | --- |
| Instance / region | `run-dev` · eu-central-1 (Frankfurt) |
| Type / arch | `t3a.medium` · amd64 / x86_64 · 2 vCPU / 4 GB |
| OS | Ubuntu 24.04 LTS amd64 (`ubuntu-noble-24.04-amd64-server`), UEFI, IMDSv2 required |
| Disk | 80 GiB gp3 |
| Public IPv4 (temporary) | `18.193.145.21` |
| Private IPv4 | `172.31.43.78` |
| Launch user / key pair | `ubuntu` · `run-sh-key` |
| Domain | `api.dev.runsheet.events` |

**Before stable deploys:** attach an **Elastic IP** and point `api.dev.runsheet.events` at it as a **DNS-only A
record** — the current public IPv4 is auto-assigned and changes on stop/start. Then update `public_ip` in
[`hosts/dev.yml`](hosts/dev.yml), `ansible_host` in [`ansible/inventory/dev.yml`](ansible/inventory/dev.yml), and the
host in [`kamal/api/config/deploy.dev.yml`](kamal/api/config/deploy.dev.yml) + [`kamal/worker/config/deploy.dev.yml`](kamal/worker/config/deploy.dev.yml).

### AWS operator setup (managed manually — not via IaC in this branch)

Security group inbound:

- `22/tcp` from **your own IP only** (SSH)
- `80/tcp` and `443/tcp` from `0.0.0.0/0` + `::/0` (kamal-proxy / ACME / HTTPS)
- **Do NOT expose** `3000`, `3001`, `5432`, `6379` (app, worker health, Postgres, Valkey — all host-internal)

Recommended instance settings: **IMDSv2 required**, **EBS encrypted**, **termination protection enabled**, and an
**Elastic IP attached**.

### Domains

| Surface | dev | prd | Hosting |
| --- | --- | --- | --- |
| api | `api.dev.runsheet.events` | `api.runsheet.events` | EC2 VM (Kamal + kamal-proxy) |
| marketing | `dev.runsheet.events` | `runsheet.events` | Cloudflare Pages |
| dashboard | `app.dev.runsheet.events` | `app.runsheet.events` | Cloudflare Pages |
| external | `external.dev.runsheet.events` | `external.runsheet.events` | Cloudflare Pages |

**DNS for `api.*` is intentionally DNS-only (grey-cloud) A records** to the EC2 Elastic IP, so kamal-proxy's Let's
Encrypt (HTTP-01) works and SSE is not cut by Cloudflare's ~100s proxy timeout. **Tradeoff:** the origin IP is exposed
and Cloudflare's WAF/proxy is not in front of the API — security relies on the host firewall, SSH hardening, no public
Postgres/Valkey, app auth, and rate limits. To move behind Cloudflare's proxy later, use origin certs + Full(strict)
and handle SSE timeouts separately.

## Branch / deploy model

Trunk-based on `main`:

- Push to `main` → **dev VM** auto-deploys, path-filtered: `apps/api/**` changes deploy **api only**, `apps/worker/**`
  deploy **worker only**, `packages/**` deploy **both**.
- **Production** deploys are manual `workflow_dispatch` from `main`, gated by the `prd` GitHub Environment approval, by
  Git SHA.
- Migrations are explicit and separate from app deploys (manual; prd approval-gated).
- Static frontends deploy via their own Cloudflare Pages workflows.

## Repository layout

```
infra/
  hosts/        dev.yml + prd.yml.example     — host descriptors (source of truth)
  ansible/      inventory + playbooks + roles — provision a fresh VM reproducibly
  kamal/        api/ + worker/ deploy configs — Kamal deploy over SSH
  secrets/      .sops.yaml + <env>/*.env.enc  — SOPS + age (dotenv)
  bin/          fail-fast wrappers            — provision / deploy / migrate / verify / backup
  docker/       migrate.Dockerfile            — drizzle-kit migration runner image
  adr/          0013–0016                     — the VM-migration decisions (0001–0012 = legacy GCP)
```

## Common operations

> Prerequisites (local or CI): `ssh` access as `deploy@<vm>`, `sops` + `age`, Docker w/ buildx, and Kamal (pinned via
> `infra/kamal/Gemfile`). CI authenticates with the `SOPS_AGE_KEY` secret. All `infra/bin/*` scripts take `<env>` =
> `dev` | `prd`.

**Provision a fresh VM** (Ansible). Bootstrap creates the `deploy` user (connecting as `ubuntu` with the EC2 key
pair), then provision configures everything (connecting as `deploy`). `ANSIBLE_PRIVATE_KEY_FILE` is optional — when
unset, Ansible uses the inventory / your local SSH config / agent:

```bash
ANSIBLE_PRIVATE_KEY_FILE=~/.ssh/run-sh-key.pem infra/bin/bootstrap-server dev
ANSIBLE_PRIVATE_KEY_FILE=~/.ssh/run-sh-key.pem infra/bin/provision-server dev
```

**Deploy** (CI does this on push to `main`; manual form shown):

```bash
infra/bin/deploy-api dev <git-sha>
infra/bin/deploy-worker dev <git-sha>
infra/bin/rollback-api dev              # kamal rollback
```

**Run migrations** (explicit; builds/runs the migrator image against the VM's local Postgres):

```bash
infra/bin/migrate dev <git-sha>         # prd is manual + approval-gated
```

**Edit / encrypt / decrypt secrets** (SOPS + age; plaintext never committed):

```bash
infra/bin/decrypt-secret dev api        # → stdout
infra/bin/encrypt-secret dev api        # edit + re-encrypt infra/secrets/dev/api.env.enc
```

**Access Postgres** via SSH tunnel (DB is localhost-only on the VM):

```bash
ssh -L 5433:localhost:5432 deploy@api.dev.runsheet.events
# then connect a local client to localhost:5433 (db/user/password from the postgres secret)
```

**Backups** (pgBackRest):

```bash
infra/bin/backup-now dev
infra/bin/restore-check dev             # verify a restore is possible
```

**Verify a deployment** (`infra/bin/verify dev`): API `/health`, worker container health, Postgres + Valkey reachable,
disk, pgBackRest status, and the Docker/UFW firewall assertions (public cannot reach 5432/6379; bridge can).

## Cloudflare Pages (unchanged)

The three static apps stay on Cloudflare Pages, deployed by `deploy-web.yml` / `deploy-dashboard.yml` /
`deploy-external.yml` (wrangler). Frontends read `VITE_API_URL` (`https://api.dev.runsheet.events` /
`https://api.runsheet.events`). Object storage (R2, `S3_*`) is operator-managed. No server-only secrets in Pages build env.

## Intentionally not included yet

- Off-box production backups (S3/R2) + a tested restore — **required before prod is considered safe**.
- Cloudflare WAF/proxy in front of the API (DNS-only for now; see the tradeoff above).
- A monitoring stack (Prometheus/Grafana/Loki) — relying on Sentry + Docker/journald logs + `infra/bin/verify`.
- A database admin UI (only ever behind SSH tunnel / Tailscale / Cloudflare Access).
- HA / replication for Postgres or Valkey; multiple worker instances (worker is single-instance by design).
