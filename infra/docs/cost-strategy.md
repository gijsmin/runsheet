# Cost strategy

Cheap by construction: one **GCP** `e2-standard-2` VM per environment runs
`api` + `worker` + Postgres + Valkey; frontends are static on **Cloudflare Pages**;
object storage is **Cloudflare R2** (no egress fees). No managed-database,
serverless, or message-broker bills. All VMs share one project (`ado-prd`) and run
on GCP credits ([ADR 0018](../adr/0018-gcp-vm-consolidation.md)).

## 1. Cost levers (Decided)

| Lever | Choice | Why |
| --- | --- | --- |
| Compute | one `e2-standard-2` GCP VM per env (`api` + `worker`) | flat rate; no per-request / idle billing |
| Database | **native Postgres** on the VM | no managed-DB bill; loopback latency ([ADR 0014](../adr/0014-native-postgres-and-valkey-on-vm.md)) |
| Cache / messaging | **Valkey** container on the VM | no managed-broker bill ([ADR 0015](../adr/0015-valkey-messaging.md)) |
| Frontends | Cloudflare Pages | ~free static hosting + CDN |
| Object storage | Cloudflare **R2** | no egress fees |
| Orchestration | **none** (no K8s / ECS / PaaS) | no control-plane cost ([ADR 0013](../adr/0013-self-hosted-vm-ansible-kamal.md)) |

## 2. Sizing baseline (Tentative)

- `e2-standard-2` is the baseline for dev, prd, and monitoring. Resize to
  `e2-standard-4` or higher only when metrics show CPU/memory pressure.
- Monitoring likely needs a **larger disk before a larger machine**
  (Grafana LGTM data growth on Loki/Tempo/Prometheus volumes).
- Start modest; scale on observed CPU, memory, disk, Postgres, and monitoring-stack pressure.

## 3. Dev schedule savings

Dev auto-starts 09:00 and stops 22:00 Europe/Amsterdam → ~**395 h/month** of
compute (~**54%** of always-on). Persistent disks and the static IP still bill
while dev is stopped, so the saving is on compute only.

## 4. Order-of-magnitude (Tentative)

| VM | Driver | Estimate |
| --- | --- | --- |
| dev | `e2-standard-2`, ~54% uptime + disks/IP | low tens of $/mo (credit-offset) |
| prd | `e2-standard-2` always on + disks/IP + backups | tens of $/mo (credit-offset) |
| monitoring | `e2-standard-2` always on + data disk | tens of $/mo (credit-offset) |

Excludes Cloudflare (free / modest tiers for DNS, Pages, R2), the email provider
(AWS SES), and Stripe fees.

## 5. Provider note

Long-running VMs are on GCP for credits and a single-provider model. AWS remains
available for SES, AI/tooling experiments, and temporary workloads — not app VMs.
The stack stays provider-portable (Docker / Postgres / S3-compatible /
`@runsheet/pubsub` seams), so a future host change is an inventory change
([ADR 0013](../adr/0013-self-hosted-vm-ansible-kamal.md)).
