# Module: cloud-run-service

One **Cloud Run v2** service, used for both `api` and `worker` ([ADR 0002](../../adr/0002-use-cloud-run-not-kubernetes.md), [cloud-run.md](../../docs/cloud-run.md)). The two services differ only by inputs (ingress, scaling, ports, env/secrets, auth), so they share this module. Modules carry no provider block — the google provider is generated per-stack by [live/root.hcl](../../live/root.hcl).

## Key behaviours

- **Image by digest only.** `image` has **no default** and is validated to be `…@sha256:<digest>`. Every deploy passes an explicit digest via `TF_VAR_image` ([ADR 0006](../../adr/0006-deploy-cloud-run-through-terraform-with-no-deployment-manifest.md)); there is **no `lifecycle` ignore** on `image`, so Terraform owns the revision and a re-apply never rolls it back.
- **Direct VPC egress** (`PRIVATE_RANGES_ONLY`) — not a Serverless VPC Access connector. Private-IP traffic (Cloud SQL) routes through the VPC; public egress (Stripe/Resend/R2) routes normally. Needs `vpc_network` + `vpc_subnetwork` (network stack outputs).
- **DB-independent probes.** Startup + liveness hit `/health` so a DB blip never kills healthy instances; DB readiness is verified post-deploy (`/readiness`).
- **Traffic** is pinned 100% to the latest ready revision.
- **Auth.** `allow_unauthenticated = true` grants `allUsers` invoker (api, behind Cloudflare). The worker keeps it `false` and lists the `pubsub-push` SA in `invoker_members` so only OIDC Pub/Sub push can invoke it.

> **Constraint:** `cpu_idle = false` (CPU always allocated, e.g. the interim worker running background loops) requires `min_instances >= 1`. The dev worker uses `cpu_idle = true` with `min_instances = 0`.

## Usage

```hcl
module "cloud_run_api" {
  source = "../modules/cloud-run-service"

  project_id                    = "runsheet-dev" # example placeholder
  service_name                  = "dev-api"
  image                         = var.image # …/api@sha256:… via TF_VAR_image
  runtime_service_account_email = "api-runtime@runsheet-dev.iam.gserviceaccount.com"

  ingress               = "INGRESS_TRAFFIC_ALL"
  allow_unauthenticated = true
  min_instances         = 0
  max_instances         = 2
  concurrency           = 40
  cpu_idle              = true
  container_port        = 3000
  probe_port            = 3000

  vpc_network    = "…/networks/runsheet-dev-vpc"
  vpc_subnetwork = "…/subnetworks/runsheet-dev-subnet"

  env        = { NODE_ENV = "production" }
  secret_env = { DATABASE_URL = "DATABASE_URL" }
}
```

## Inputs

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `project_id` | string | — | Runtime project that owns the service. |
| `region` | string | `europe-west4` | Service region. |
| `service_name` | string | — | e.g. `dev-api`, `prd-worker`. |
| `image` | string | — | Image **by digest** (`…@sha256:…`); via `TF_VAR_image`. |
| `runtime_service_account_email` | string | — | SA the revision runs as. |
| `ingress` | string | `INGRESS_TRAFFIC_ALL` | Ingress setting. |
| `allow_unauthenticated` | bool | `false` | Grant `allUsers` invoker (api). |
| `invoker_members` | list(string) | `[]` | Extra `run.invoker` members (worker → `pubsub-push`). |
| `min_instances` | number | — | 0 = scale to zero. |
| `max_instances` | number | — | Max instances. |
| `cpu` | string | `1` | vCPU limit. |
| `memory` | string | `512Mi` | Memory limit. |
| `concurrency` | number | `80` | Max concurrent requests/instance. |
| `cpu_idle` | bool | `true` | false = CPU always allocated (needs `min_instances >= 1`). |
| `container_port` | number | `8080` | Ingress/$PORT. |
| `vpc_network` | string | — | VPC self link (Direct VPC egress). |
| `vpc_subnetwork` | string | — | Subnet self link (Direct VPC egress). |
| `env` | map(string) | `{}` | Plain env vars. |
| `secret_env` | map(string) | `{}` | `ENV_NAME => secret id` (latest version). |
| `startup_path` | string | `/health` | Startup probe path. |
| `liveness_path` | string | `/health` | Liveness probe path. |
| `probe_port` | number | `null` | Probe port; null = `container_port`. |
| `deletion_protection` | bool | `false` | Delete guard; true for prd. |

## Outputs

| Name | Description |
| --- | --- |
| `service_name` | Cloud Run service name. |
| `uri` | HTTPS URL (push endpoint host / smoke target). |
| `latest_ready_revision` | Latest ready revision name. |
