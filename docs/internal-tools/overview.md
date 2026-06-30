# Internal tooling stack — overview

Self-hosted internal/admin tools for Runsheet, deployed with **Kamal** onto the existing
application VM and fronted by the existing **kamal-proxy**. No isolated per-tool
infrastructure: they reuse the VM, kamal-proxy, GHCR, the SOPS+age secret store, the
Cloudflare/Terragrunt DNS layer, and the systemd-timer backup convention.

> **Scope.** This phase deploys **Dozzle, Beszel, and Uptime Kuma** only. Twenty CRM and the
> contact-form → CRM integration are deliberately **out of scope** — see
> [future-crm.md](future-crm.md).

## The tools

| Tool | Purpose | Subdomain (prd / dev) | Public? | State |
|------|---------|------------------------|---------|-------|
| **Dozzle** | Live container log viewer (read-only, stores nothing) | `logs.runsheet.events` / `logs-dev.runsheet.events` | Private (Cloudflare Access) | none |
| **Beszel** | Lightweight host + container monitoring (hub UI + host agent) | `monitor.runsheet.events` / `monitor-dev.runsheet.events` | Private (Cloudflare Access) | SQLite volume |
| **Uptime Kuma** | Uptime monitors + status page | `uptime.runsheet.events` / `uptime-dev.runsheet.events` | Private dashboard (Cloudflare Access) | SQLite volume |
| **Uptime Kuma** (status) | Public status page (same container) | `status.runsheet.events` / `status-dev.runsheet.events` | **Public** | — |
| **docker-socket-proxy** | Read-only Docker API gateway for Dozzle + the Beszel agent | none (internal, loopback only) | Internal | none |

## Where it runs

- **One shared VM** (the same AWS EC2 box that runs the Runsheet api + worker + Postgres +
  Valkey; dev is a `t3a.medium`, 4 GB). These tools are lightweight; each container has a
  memory cap (see the Kamal configs) to protect the box. Beszel itself watches headroom.
- **kamal-proxy** (already terminating TLS for the api) also routes the tool hostnames — no
  extra Caddy/Traefik/nginx, no second proxy.
- **No new Postgres or Valkey.** Dozzle is stateless; Beszel and Uptime Kuma use embedded
  SQLite on a host bind-mount under `/srv/runsheet/tools/`.

## Pinned versions

Pins live in each tool's wrapper `Dockerfile` (`FROM <image>:<tag>`). Never `latest`.

| Tool | Upstream image | Pin |
|------|----------------|-----|
| Dozzle | `amir20/dozzle` | `v10.6.2` |
| Beszel hub | `henrygd/beszel` | `0.18.7` |
| Beszel agent | `henrygd/beszel-agent` | `0.18.7` |
| Uptime Kuma | `louislam/uptime-kuma` | `2.4.0` |
| docker-socket-proxy | `tecnativa/docker-socket-proxy` | `0.3.0` |

## Layout of this change

```
infra/kamal/tools/<tool>/
  Dockerfile                 # FROM upstream:<pin> + LABEL service=… (thin wrapper)
  config/deploy.yml          # base Kamal config
  config/deploy.dev.yml      # dev destination (host + proxy host)
  config/deploy.prd.yml      # prd destination (host placeholder until the prd VM exists)
infra/bin/deploy-tool        # build wrapper -> GHCR -> kamal deploy (--config-only renders)
infra/bin/bootstrap-tools-secrets  # env checks + Origin cert -> SOPS + report manual items
infra/bin/bootstrap-dozzle-users   # bcrypt users.yml (fallback auth)
infra/bin/bootstrap-beszel-agent   # validate KEY/TOKEN + boot the agent (phase 2)
infra/bin/rollout-tools-dev  # full dev rollout + verification (--check = dry run)
infra/bin/rollout-tools-prd  # guarded prd rollout (inert until prd vm_ip is set)
infra/bin/tools-backup-now   # trigger a backup on the VM
infra/ansible/roles/tools/   # host data dirs + daily SQLite backup timer
infra/ansible/playbooks/tools.yml
infra/secrets/<env>/tools-*.env.enc.example
infra/modules/cloudflare-access/        # Cloudflare Access apps + allow policy
infra/live/<env>/cloudflare-access/     # per-env Access stack
infra/live/<env>/cloudflare-dns/        # proxied A records (added)
.github/workflows/tools-config-check.yml
docs/internal-tools/         # this directory
```

## Read next

- [automation.md](automation.md) — what's automated vs scripted vs still-manual (start here for rollout).
- [deployment.md](deployment.md) — how to build, deploy, upgrade, and roll back.
- [domains.md](domains.md) — subdomains, DNS, edge/origin TLS, Cloudflare Access.
- [security.md](security.md) — access model, the origin-bypass caveat, the Docker socket, secrets.
- [backups.md](backups.md) — what is backed up and how to restore.
- [future-crm.md](future-crm.md) — the deferred Twenty CRM / contact-form phase.
