# Cost Strategy

Keep costs low. Use existing GCP credits **now**, but design so the bill is reasonable **without** credits — never
build a dependency on future credits.

## 1. Cost levers (Decided)

| Lever | Choice | Why |
| --- | --- | --- |
| Compute | Cloud Run, scale-to-zero in dev | No idle cost in dev; pay per request. |
| Kubernetes | **None** | GKE control-plane + node cost is unjustified at this scale. |
| Database | Cloud SQL shared-core for dev/beta | Cheapest managed Postgres that works. |
| Load Balancer | **Avoid initially** | Cloudflare fronts traffic; an LB adds ~fixed monthly cost. |
| Cloud NAT | **Avoid unless needed** | Hourly + data-processing cost; only for static egress IPs. |
| Redis | **None until needed** | Avoid a standing managed-cache bill. |
| VPC egress | **Direct VPC egress**, not Serverless connector | Connector has always-on instance cost. |
| Object storage | Cloudflare **R2** | No egress fees vs. typical S3 egress. |

## 2. Estimated monthly cost (Tentative — order of magnitude)

| Stage | Estimate | Driver |
| --- | --- | --- |
| Dev only | **~$10–20/mo** | Mostly Cloud SQL `db-f1-micro`; Cloud Run scales to zero. |
| Prd beta | **~$50–100/mo** (prd env total) | Cloud SQL `db-g1-small` + `api` **and (during beta) `worker`** min-1 Cloud Run. Frontends on Cloudflare Pages ≈ $0. |
| First serious customers | **~$90–150/mo** (dev + prd combined) | Cloud SQL Enterprise dedicated-core 1 vCPU / 3.75 GiB. |
| Event-critical nights | Higher (temporary) | HA Cloud SQL + raised Cloud Run min instances for the window. |

These exclude Cloudflare (modest/free-tier for DNS/CDN early), email provider, and Stripe fees.

## 3. Where the money goes (Decided focus)

1. **Cloud SQL** is the dominant cost early — right-size it per [cloud-sql.md](cloud-sql.md), don't over-provision before
   customers exist.
2. **Cloud Run min instances** — in prd, `api` (and `worker` during beta) run min-1; that is the main steady
   Cloud Run cost. `worker` drops to min-0 only after the Pub/Sub + Scheduler migration ([cloud-run.md](cloud-run.md)).
   Dev stays at zero.
3. Everything else (Pub/Sub, Secret Manager, Artifact Registry, logging) is small at beta volume.

## 4. Cost guardrails (Tentative)

- Set a **billing budget + alert** per project.
- Keep dev at scale-to-zero; don't leave dev `worker` min-1 unless a loop requires it
  ([pubsub-worker.md](pubsub-worker.md)).
- Turn HA **off** outside event-critical windows.
- Review Cloud Logging retention — default retention is fine; avoid expensive log sinks early.

## 5. Portability as cost insurance (Decided)

The Docker / Postgres / S3-compatible boundaries ([overview.md](overview.md) §4) mean we can move to AWS or Hetzner if
GCP economics stop making sense after credits. That option is the hedge — we don't pre-build for it.
