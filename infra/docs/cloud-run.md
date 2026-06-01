# Cloud Run

Two services run on Cloud Run — **`api` and `worker`**. Terraform owns the service definition (image + config) — see
[terraform-terragrunt.md](terraform-terragrunt.md) and [ADR 0006](../adr/0006-deploy-cloud-run-through-terraform-with-no-deployment-manifest.md).

> **Updated by [ADR 0010](../adr/0010-separate-marketing-and-dashboard.md):** the frontends (`web`, `dashboard`) are
> static Cloudflare Pages, not Cloud Run. The `web` rows below were removed; only `api` + `worker` remain.

## 1. Sizing — production (beta) (Decided)

| Service | min | max | CPU | Memory | Concurrency | DB pool max | Trigger |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | --- |
| `prd-api` | 1 | 3 | 1 vCPU | 512 MiB | ~40 | 3–5 | HTTP (Cloudflare) |
| `prd-worker` | 1\* | 1–3 (start 1) | 1 vCPU | 512 MiB | 1–5 | 1–3 | Pub/Sub push |

## 2. Sizing — dev (Decided)

| Service | min | max | CPU | Memory | Trigger |
| --- | :-: | :-: | :-: | :-: | --- |
| `dev-api` | 0 | 1–2 | 1 vCPU | 512 MiB | HTTP |
| `dev-worker` | 0 | 1 | 1 vCPU | 512 MiB | Pub/Sub push |

> **\* `prd-worker` min instances — do not set to `0` yet.**
>
> - **Current beta reality: `1`.** While the worker runs always-on loops (the domain-event relay,
>   email/billing outbox drains, over-limit reconciliation), it needs a continuously running instance. Setting prd
>   `worker` to min `0` now would **stall those loops** (emails not sent, outbox not drained, events not relayed).
> - **Target: `0`.** Only **after** Pub/Sub push + Cloud Scheduler replace the always-on loops (see
>   [pubsub-worker.md](pubsub-worker.md)); this migration is non-urgent.
>
> `dev-worker` may stay min `0` (dev tolerates cold async — work is processed only while the worker is awake). The hard
> rule is about **prd**. Tracked in [open-questions.md](open-questions.md).

## 3. Health probes (Decided — map to real endpoints)

Keep **liveness independent of the database**: a transient DB blip must not make Cloud Run kill otherwise-healthy
instances. DB-dependent checks (API readiness, worker `/ready`) are **readiness/smoke** checks — used for deploy gating
and load-balancer readiness, **not** liveness.

| Service | Startup probe | Liveness probe | Readiness / smoke endpoint | Notes |
| --- | --- | --- | --- | --- |
| `api` | TCP/HTTP on `$PORT` (process up) | process up — **no DB** | `GET /readiness` (DB-dependent) — **existing** | Use `/readiness` for deploy smoke, never as liveness. |
| `worker` | TCP on health port | `GET /health` (`:3001`, process up) — **existing** | `GET /ready` (`:3001`, `SELECT 1`) — **existing** | `WORKER_HEALTH_PORT` default 3001. |

Worker probe semantics come from [`docs/dev/async-jobs-and-events.md`](../../docs/dev/async-jobs-and-events.md):
`/ready` returns `200` when `SELECT 1` succeeds; `/health` returns `200` while the process is up. Endpoints marked
**existing** are live today.

## 4. Env and secrets wiring (Decided)

- **Non-secret config** (instances, CPU/memory, concurrency, timeouts, safe flags) → Terraform variables, visible in
  `terraform plan`.
- **Secrets** → referenced from Secret Manager by name; values are never in Terraform. See [secrets-sops.md](secrets-sops.md).
- Each service runs as its **own runtime service account** (`api-runtime`, `worker-runtime`) with least privilege —
  see [iam.md](iam.md).

Per-service env, abbreviated (full list in the repo-root `.env.example` and the async-jobs doc):

| Service | Needs |
| --- | --- |
| `api` | `DATABASE_URL`, `TOKEN_SECRET`, `DASHBOARD_ORIGIN`, `MAIL_*`, `STRIPE_*`, `S3_*` (R2), Pub/Sub publish |
| `worker` | `DATABASE_URL`, `MAIL_PROVIDER` + provider key + `MAIL_OUTBOX_BODY_ENCRYPTION_KEY` (must match `api`), `STRIPE_SECRET_KEY`, worker flags |

## 5. Bootstrap image strategy (Decided)

Terraform owns the Cloud Run image, so the **first** apply of a service needs an image to point at:

1. **Preferred (once Dockerfiles exist):** build and push the real `api`/`worker` images, then create the service
   pointing at that digest.
2. **Fallback for first creation only:** a minimal placeholder image to materialize the service, then immediately deploy
   the real image.

**Steady state never uses `latest`.** Deploy by digest (`...@sha256:...`); version tags are for humans. See
[releases-and-versioning.md](releases-and-versioning.md).

## 6. Scaling notes (Tentative)

- Keep `prd-api` at min `1` to avoid cold-start latency on customer traffic.
- For important event nights, temporarily raise min instances (see the runbook in [operations.md](operations.md)).
- Concurrency values are starting points; tune from real latency/CPU once we have traffic.
