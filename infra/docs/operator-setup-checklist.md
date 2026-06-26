# Operator setup checklist (GitHub + GCP)

The single "have I configured everything so the CI/CD workflows run?" checklist. It is **verification
oriented** and **cross-links** rather than duplicates: the detailed one-time gcloud IAM glue and the
P0 foundation checks live in [cloud-run-deploy-runbook.md](cloud-run-deploy-runbook.md); the identity
model and foundation-apply roles live in [iam.md](iam.md); the secret model lives in
[secrets-sops.md](secrets-sops.md).

Everything here is an **operator action**. None of it is run by CI — the agent that authored this doc
did **not** execute any of it. Run these yourself with operator credentials.

## 0. Where the values come from

Most GCP values are emitted by `infra/bootstrap`. After it is applied:

```sh
tofu -chdir=infra/bootstrap output     # workload_identity_provider, deploy/plan SA, AR prefix, sops_kms_key_id, state bucket
```

## 1. GitHub variables, secrets & files

`Settings → Secrets and variables → Actions`. Variables are non-sensitive; secrets are masked.
`GITHUB_TOKEN` is provided automatically — do **not** set it.

| Item | Source | GitHub target | Scope | Required for | How to verify |
| --- | --- | --- | --- | --- | --- |
| WIF provider | bootstrap `workload_identity_provider` | `GCP_WORKLOAD_IDENTITY_PROVIDER` | repo **var** | every GCP workflow (auth) | `gh variable list` |
| Deploy SA | bootstrap `deploy_service_account_email` (`github-deploy@ado-shared…`) | `GCP_DEPLOY_SERVICE_ACCOUNT` | repo **var** | deploy, infra-apply, sync-secrets, release-production, roll-service | `gh variable list` |
| Plan SA | bootstrap `plan_service_account_email` (read-only viewer) | `GCP_PLAN_SERVICE_ACCOUNT` | repo **var** | infra-plan | `gh variable list` |
| Artifact Registry prefix | bootstrap `artifact_registry_image_path_prefix` (`europe-west4-docker.pkg.dev/ado-shared/runsheet`) | `GCP_ARTIFACT_REGISTRY` | repo **var** | deploy, release-production, roll-service (digest resolve) | `gh variable list` |
| Region | `europe-west4` (`infra/live/*/env.hcl`) | `GCP_REGION` | repo **var** | every GCP workflow | `gh variable list` |
| dev project id | `ado-dev` | `GCP_PROJECT_ID` | **dev env** var | deploy/sync/roll dev, release-production `resolve` | `gh variable list --env dev` |
| prd project id | `ado-prd` | `GCP_PROJECT_ID` | **prd env** var | release-production `deploy`, sync/roll prd | `gh variable list --env prd` |
| dev Cloud SQL | `runsheet-db` | `CLOUD_SQL_INSTANCE` | **dev env** var | dev migrations (deploy.yml) | `gh variable list --env dev` |
| prd Cloud SQL | `runsheet-db` | `CLOUD_SQL_INSTANCE` | **prd env** var | prd migrations (release-production) | `gh variable list --env prd` |
| Cloudflare API token | Cloudflare dashboard (Account → Pages: Edit; R2: Edit; Zone → DNS: Edit, Zone: Read) | `CLOUDFLARE_API_TOKEN` | repo **secret** | deploy-web, deploy-dashboard | `gh secret list` |
| Cloudflare account id | Cloudflare dashboard | `CLOUDFLARE_ACCOUNT_ID` | repo **secret** | deploy-web, deploy-dashboard | `gh secret list` |
| Sentry org / project *(opt)* | Sentry | `SENTRY_ORG`, `SENTRY_PROJECT` | repo **var** | source-map upload (deploy.yml) | `gh variable list` |
| Sentry auth token *(opt)* | Sentry | `SENTRY_AUTH_TOKEN` | repo **secret** | source-map upload (deploy.yml) | `gh secret list` |
| SOPS KMS key | bootstrap `sops_kms_key_id` | `infra/secrets/.sops.yaml` (`gcp_kms`) | repo file | secret edit/sync | `grep gcp_kms infra/secrets/.sops.yaml` |
| Terraform state bucket | bootstrap `state_bucket_name` | `infra/live/*/env.hcl` (`state_bucket`) | repo file | every terragrunt run | `terragrunt … init` succeeds |

> `CLOUDFLARE_ACCOUNT_ID` is consumed as `secrets.CLOUDFLARE_ACCOUNT_ID` by the Pages workflows, so set
> it as a **secret** even though it is not itself sensitive (matches the workflow, not the prose in
> [ci-cd.md](ci-cd.md) §2).

## 2. GitHub Environments

Create two Environments under `Settings → Environments`. The approval split is load-bearing:

| Environment | Required reviewers | Branch restriction | Per-env vars |
| --- | --- | --- | --- |
| `dev` | **None** | none needed | `GCP_PROJECT_ID=ado-dev`, `CLOUD_SQL_INSTANCE=runsheet-db` |
| `prd` | **Yes** (≥1) | **`main` only** (if supported) | `GCP_PROJECT_ID=ado-prd`, `CLOUD_SQL_INSTANCE=runsheet-db` |

> **`dev` must NOT require reviewers.** `release-production.yml`'s `resolve` job runs in
> `environment: dev` (it reads ado-dev's current Cloud Run digests). A reviewer gate on `dev` would
> pause **every** prd promotion at the resolve step. The prd approval is the `deploy` job's
> `environment: prd` gate. The same holds for the `dev` side of deploy.yml / sync-secrets / roll-service.

## 3. GCP IAM (cross-links — do not duplicate here)

- **Deploy SA day-to-day roles** (`run.admin`, `cloudsql.client`, `serviceAccountUser` on the runtime
  SAs, subnet `networkUser`, `DATABASE_URL` accessor, cross-project AR reader): the gcloud block in
  [cloud-run-deploy-runbook.md → One-time IAM glue](cloud-run-deploy-runbook.md).
- **Deploy SA foundation-apply roles** (per stack): [iam.md §3 table](iam.md).
- **Plan SA**: `roles/viewer` on dev+prd + `storage.objectViewer` on the state bucket ([iam.md §3](iam.md)).
- **Runtime SAs + per-secret accessor IAM**: owned by Terraform (the `iam` + `secrets` stacks) — no
  manual grant.

## 4. Verify (read-only)

```sh
gh variable list                                   # repo vars present
gh variable list --env dev                          # GCP_PROJECT_ID=ado-dev, CLOUD_SQL_INSTANCE=runsheet-db
gh variable list --env prd                          # GCP_PROJECT_ID=ado-prd, CLOUD_SQL_INSTANCE=runsheet-db
gh secret list                                      # CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID (+ optional SENTRY_AUTH_TOKEN)
gh api repos/{owner}/{repo}/environments | jq '.environments[].name'             # dev + prd
gh api repos/{owner}/{repo}/environments/prd | jq '.protection_rules'            # has required_reviewers
gh api repos/{owner}/{repo}/environments/dev | jq '.protection_rules'            # EMPTY (no reviewers)
```

Foundation / IAM readiness: run the P0 block in [cloud-run-deploy-runbook.md](cloud-run-deploy-runbook.md)
(`gcloud projects describe …`, `gcloud artifacts repositories list …`, `terragrunt output`).

## 5. Pre-first-deploy checklist

- [ ] Repo vars set (WIF provider, deploy SA, plan SA, AR prefix, region).
- [ ] `dev` Environment vars set (`ado-dev`, `runsheet-db`).
- [ ] `prd` Environment vars set (`ado-prd`, `runsheet-db`).
- [ ] Repo secrets set (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`; optional `SENTRY_AUTH_TOKEN`).
- [ ] `dev` Environment has **no** required reviewers.
- [ ] `prd` Environment has **required reviewers** and (if supported) **`main`-only** branch restriction.
- [ ] Deploy SA day-to-day + foundation roles granted ([runbook](cloud-run-deploy-runbook.md), [iam.md](iam.md)).
- [ ] Plan SA has `viewer` + state-bucket `objectViewer`.
- [ ] `infra/secrets/.sops.yaml` has the real `sops_kms_key_id`; `env.hcl` has the real `state_bucket`.
- [ ] prd placeholders replaced (`set-real-*`, `price_set_me`) — the deploy plan gate fails prd until then ([runbook](cloud-run-deploy-runbook.md)).
