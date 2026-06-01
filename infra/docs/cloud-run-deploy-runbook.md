# Cloud Run deploy runbook (api + worker)

Operator guide for the Phase 3+ deploy pipeline. The IaC + workflows are implemented; this
covers the one-time setup (GitHub config, IAM, secrets) and the day-to-day flow.

## What is implemented

- **Module** [`cloud-run-service`](../modules/cloud-run-service) (one v2 service for api + worker) and
  [`pubsub-subscriptions`](../modules/pubsub-subscriptions) (OIDC push subs + DLQ).
- **Stacks** `infra/live/{dev,prd}/{cloud-run-api,cloud-run-worker,pubsub-worker-subscriptions}`,
  plus the prd GCP foundation (project-services, network, cloud-sql, iam, secrets, pubsub).
- **Workflows** `.github/workflows/deploy.yml` (plan → build → deploy) + `infra-plan.yml`, and the
  `setup-workspace` composite. Guards `scripts/check-{pubsub-registry-sync,required-env}.mjs`.
- **Image ownership**: Terraform owns the digest (ADR 0006). CI passes `TF_VAR_image=<digest>`; no `gcloud run deploy`.

## Pub/Sub model: coarse channels

One GCP topic per **channel** (`email`, `analytics`, `contact-form`, `workspace-events`) + a shared
`dead-letter`. Events ride on a channel; the event name travels in the envelope so the worker
dispatches per-event. Each registry topic ([`packages/pubsub/src/registry.ts`](../../packages/pubsub/src/registry.ts))
declares a `channel` + a `deliveryPolicy` (`handled` | `fireAndForget` | `futureOnly`). A push
subscription is created **per channel that carries a `handled` event** (today: `workspace-events`).
The `check:pubsub-sync` guard (CI + the deploy plan gate) enforces channels↔topics and
handler-vs-policy consistency. **To add a flow:** add the registry topic (channel + `handled`), add
the worker handler, ensure the channel has a subscription.

## P0 — verify foundation before deploying

Run as an operator with credentials (the committed project IDs are placeholders — use the real ones):

```sh
gcloud projects describe runsheet-shared runsheet-dev runsheet-prd
gcloud artifacts repositories list --project runsheet-shared            # expect: runsheet (europe-west4)
gcloud iam workload-identity-pools list --location global --project runsheet-shared
# Foundation applied? (per env)
cd infra/live/dev/network && terragrunt output
```

If the foundation is missing, apply `infra/bootstrap` then the dev/prd foundation stacks
(`project-services → network → cloud-sql → iam → secrets → pubsub`) before the cloud-run stacks.

## One-time GitHub config

**Variables** (`Settings → Secrets and variables → Actions → Variables`):

| Scope | Variable | Value |
| --- | --- | --- |
| repo | `GCP_WORKLOAD_IDENTITY_PROVIDER` | bootstrap output `workload_identity_provider` |
| repo | `GCP_DEPLOY_SERVICE_ACCOUNT` | `github-deploy@runsheet-shared.iam.gserviceaccount.com` |
| repo | `GCP_PLAN_SERVICE_ACCOUNT` | a **read-only** viewer SA (for `infra-plan.yml`) |
| repo | `GCP_ARTIFACT_REGISTRY` | `europe-west4-docker.pkg.dev/runsheet-shared/runsheet` |
| repo | `GCP_REGION` | `europe-west4` |
| repo *(opt)* | `SENTRY_ORG`, `SENTRY_PROJECT` | source-map upload |
| env `dev` | `GCP_PROJECT_ID`, `CLOUD_SQL_INSTANCE` | `runsheet-dev`, `runsheet-db` |
| env `prd` | `GCP_PROJECT_ID`, `CLOUD_SQL_INSTANCE` | `runsheet-prd`, `runsheet-db` |

**Secrets**: optional `SENTRY_AUTH_TOKEN`. **Environments**: create `dev` and `prd`; add **required
reviewers** to `prd` (this is what gates prd migrate+apply).

## One-time IAM glue (gcloud)

Per env project (`PROJECT=runsheet-dev`, then `runsheet-prd`), grant the deploy SA the scoped roles:

```sh
DEPLOY=github-deploy@runsheet-shared.iam.gserviceaccount.com
for ROLE in roles/run.admin roles/cloudsql.client; do
  gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$DEPLOY" --role="$ROLE"
done
# Deploy each service as its runtime SA:
for SA in api-runtime worker-runtime; do
  gcloud iam service-accounts add-iam-policy-binding "$SA@$PROJECT.iam.gserviceaccount.com" \
    --member="serviceAccount:$DEPLOY" --role=roles/iam.serviceAccountUser
done
# Direct VPC egress on the subnet + migration secret access:
gcloud compute networks subnets add-iam-policy-binding runsheet-subnet --region=europe-west4 --project="$PROJECT" \
  --member="serviceAccount:$DEPLOY" --role=roles/compute.networkUser
gcloud secrets add-iam-policy-binding DATABASE_URL --project="$PROJECT" \
  --member="serviceAccount:$DEPLOY" --role=roles/secretmanager.secretAccessor
# Cross-project image pull: the Cloud Run service agent reads the shared Artifact Registry repo:
NUM=$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')
gcloud artifacts repositories add-iam-policy-binding runsheet --location=europe-west4 --project=runsheet-shared \
  --member="serviceAccount:service-$NUM@serverless-robot-prod.iam.gserviceaccount.com" \
  --role=roles/artifactregistry.reader
```

The plan SA (`GCP_PLAN_SERVICE_ACCOUNT`) needs `roles/viewer` on dev + prd and read on the state bucket.
(`pubsub-push → run.invoker` on the worker, and the Pub/Sub agent's `serviceAccountTokenCreator`, are
managed by Terraform — the cloud-run-worker + pubsub-subscriptions modules.)

## Secrets (SOPS → Secret Manager)

Terraform creates the secret **containers** + accessor IAM ([`secrets` stack](../live/dev/secrets/terragrunt.hcl));
**payloads** are SOPS-encrypted in git and synced to Secret Manager versions by an operator/CI step.
`DATABASE_URL` is the full `postgres://USER:PASS@<private-ip>:5432/runsheet` (built after `cloud-sql`
applies). Object-storage creds use the `S3_*` names (R2 is S3-compatible).

## prd placeholders

`infra/live/prd/cloud-run-api/terragrunt.hcl` ships placeholders (`set-real-*`, `price_set_me`).
The deploy plan gate **fails a prd deploy** until they're replaced with real values (OAuth client id,
R2 endpoint, Stripe price ids). Replace them (or move to env-scoped vars) before the first prd deploy.

## Day-to-day flow

- **PR** → `ci.yml` + `infra-plan.yml` + `deploy.yml`'s plan job as a **dry-run** (prints the plan table,
  runs the validation gates). No build/migrate/apply.
- **Push to main** → deploys changed services to **dev** (web/dashboard self-deploy to prd Pages via
  their own workflows; foundation via `infra-apply`/manual).
- **Prd** → `workflow_dispatch` (env=prd). The `deploy` job's `prd` Environment approval gates the whole
  job → migrations (Auth Proxy on `127.0.0.1`, before any apply) → `terragrunt apply` api then worker →
  smoke (api `/readiness`, worker `Ready`) → drift evidence.
- **Config-only** → dispatch with `config_only=true` (reuses the current digest; no rebuild).

## Worker scale-to-zero gate

prd worker stays **`min=1` / `cpu_idle=false`** while the always-on loops (domain-event relay, email +
billing outbox, over-limit) poll. Drop to `min=0` / `cpu_idle=true` only after those drains move to
Pub/Sub push + Cloud Scheduler. dev runs `min=0` already.
