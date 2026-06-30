# Cost strategy

Cheap by construction and provider-portable: a **single self-hosted VM** runs `api` + `worker` + Postgres + Valkey, the
frontends are static on **Cloudflare Pages**, and object storage is **Cloudflare R2** (no egress fees). There are no
managed-database, serverless, or message-broker bills.

## 1. Cost levers (Decided)

| Lever | Choice | Why |
| --- | --- | --- |
| Compute | single self-hosted EC2 VM (`api` + `worker`) | flat hourly rate; no per-request / idle serverless billing |
| Database | **native Postgres** on the VM | no managed-DB bill; loopback latency ([ADR 0014](../adr/0014-native-postgres-and-valkey-on-vm.md)) |
| Cache / messaging | **Valkey** container on the VM | no managed-broker bill ([ADR 0015](../adr/0015-valkey-messaging.md)) |
| Frontends | Cloudflare Pages | ~free static hosting + CDN |
| Object storage | Cloudflare **R2** | no egress fees vs. typical S3 egress |
| Orchestration | **none** (no K8s / ECS / PaaS) | no control-plane cost ([ADR 0013](../adr/0013-self-hosted-vm-ansible-kamal.md)) |

## 2. Order-of-magnitude (Tentative)

| Stage | Driver | Estimate |
| --- | --- | --- |
| dev | `t3a.medium` VM + gp3 EBS | low tens of $/mo |
| prd | `t3a.large` VM + gp3 EBS + backups | tens of $/mo |

Excludes Cloudflare (free / modest tiers early for DNS, Pages, R2), the email provider, and Stripe fees.

## 3. Portability as cost insurance (Decided)

Nothing depends on AWS beyond the VM itself. The Docker / Postgres / S3-compatible / `@runsheet/pubsub` seams
([overview.md](overview.md) §4) mean moving to Hetzner / Netcup is a host-inventory change
([ADR 0013](../adr/0013-self-hosted-vm-ansible-kamal.md)) — the hedge if AWS economics stop making sense.
