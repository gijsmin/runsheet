# Dev environment (foundation: Phase 2A–2C)

The dev foundation: project APIs, runtime service accounts, Secret Manager containers (2A); the VPC + Private Service
Access + private-IP Cloud SQL (2B); and Pub/Sub **topics** (2C). **No** Cloud Run yet, and **no** Pub/Sub subscriptions
or DLQs yet (the worker service doesn't exist) — those are later phases
([implementation-roadmap.md](../../docs/implementation-roadmap.md)).

## Required inputs (`env.hcl`)

All are **placeholders** today; set real values (no secrets) before applying:

| Local | Meaning | Source |
| --- | --- | --- |
| `project_id` | Dev runtime project | your dev project (e.g. `runsheet-dev`) |
| `region` | Default region | `europe-west4` |
| `state_bucket` | Terraform state bucket | bootstrap output `state_bucket_name` |
| `state_project` | Project owning the state bucket | the shared project |

## Apply order

Apply in dependency order (Terragrunt enforces it for `run --all`):

1. **`project-services`** — enables `serviceusage`, `cloudresourcemanager`, `iam`, `secretmanager`, `compute`,
   `servicenetworking`, `sqladmin` (enabling an API ≠ creating a resource; later-phase APIs are listed commented in the
   stack). **Prerequisite:** the dev project must already have the **Service Usage** and **Cloud Resource Manager** APIs
   enabled — on by default for most projects; if the first apply errors while enabling services, run
   `gcloud services enable serviceusage.googleapis.com cloudresourcemanager.googleapis.com --project <dev-project>` and
   re-apply.
2. **`iam`** — creates the four runtime service accounts (identities only).
3. **`secrets`** — creates secret containers and grants each SA access to only the secrets it needs (depends on `iam`).
4. **`network`** — VPC + regional subnet + Private Service Access (PSA range + service networking connection); no NAT,
   LB, or VPC connector (depends on `project-services`).
5. **`cloud-sql`** — private-IP-only Postgres instance + app database (depends on `network` and `project-services`).
6. **`pubsub`** — Pub/Sub **topics** only (depends on `project-services`; independent of `network`/`cloud-sql`). No
   subscriptions, DLQs, or IAM yet.

```sh
cd infra/live/dev
terragrunt run --all -- plan
terragrunt run --all -- apply
# or per stack in order: project-services -> iam -> secrets -> network -> cloud-sql -> pubsub
```

Full order from scratch: **bootstrap → dev/project-services → dev/iam → dev/secrets → dev/network → dev/cloud-sql → dev/pubsub**.

## Service accounts (`iam` stack)

| SA | Purpose | Roles granted **now** | Roles deferred to later stacks |
| --- | --- | --- | --- |
| `api-runtime` | api Cloud Run | (none) | secret access (secrets stack) · Cloud SQL client · Pub/Sub publisher |
| `web-runtime` | web (SSR) Cloud Run | (none) | secret access (secrets stack). **No** DB / Pub/Sub ever |
| `worker-runtime` | worker Cloud Run | (none) | secret access (secrets stack) · Cloud SQL client |
| `pubsub-push` | Pub/Sub → worker push identity | (none) | `roles/run.invoker` on the **worker service only** |

Identities are created here; **resource-scoped roles are granted by the stack that owns the resource** (least privilege).
`roles/cloudsql.client` for `api-runtime`/`worker-runtime` is **not** granted in Phase 2B (nothing connects yet) — it
lands in the Cloud Run phase when those services exist. `web-runtime` never gets Cloud SQL access.

## Secrets (`secrets` stack) — containers only, no payloads

Terraform creates the **containers and access IAM** only. Values are synced separately (SOPS → Secret Manager) by CI;
nothing secret is in Terraform or state ([secrets-sops.md](../../docs/secrets-sops.md)).

Per-secret access (who can read what):

| Secret (placeholder name) | api | web | worker |
| --- | :-: | :-: | :-: |
| `DATABASE_URL` | ✅ | ❌ | ✅ |
| `INTERNAL_API_TOKEN` | ✅ | ✅ | ❌ |
| `JWT_SECRET` | ✅ | ❌ | ❌ |
| `COOKIE_SECRET` | ✅ | ❌ | ❌ |
| `STRIPE_SECRET_KEY` | ✅ | ❌ | ✅ |
| `EMAIL_PROVIDER_API_KEY` | ❌ | ❌ | ✅ |
| `ORIGIN_SHARED_SECRET` | ✅ | ✅ | ❌ |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_BUCKET` / `R2_ENDPOINT` | ✅ | ❌ | ✅ |

> **Secret names are placeholders** following the documented "likely secrets" list. Reconcile with the app's actual env
> var names before wiring values — open items: `S3_*` vs `R2_*`, and `JWT_SECRET` vs the code's `TOKEN_SECRET`
> ([open-questions.md](../../docs/open-questions.md)). Adjust the `secret_access` map in `secrets/terragrunt.hcl`.

Secret replication defaults to **user-managed `europe-west4`** for EU data residency.

## Network & Cloud SQL (Phase 2B)

- **`network`** creates the VPC, a regional subnet, and Private Service Access. The subnet is foundation for **later
  Cloud Run Direct VPC egress** — Phase 2B does **not** create Cloud Run or wire egress.
- **`cloud-sql`** creates a **private-IP-only** Postgres instance (`ipv4_enabled = false`, no public IPv4) plus the app
  database; dev sizing per [cloud-sql.md](../../docs/cloud-sql.md) §1 (`db-f1-micro`, `POSTGRES_16`, 10 GiB `PD_SSD`,
  `ZONAL`, backups off, PITR off, `deletion_protection = false`).
- **DB user/password are deliberately not Terraform-managed** — that would put the credential in Terraform state. No
  `google_sql_user` / `random_password` exists. The user is bootstrapped out-of-band; the password and `DATABASE_URL`
  are synced via **SOPS → Secret Manager** (the `DATABASE_URL` container lives in the `secrets` stack). See
  [secrets-sops.md](../../docs/secrets-sops.md).

## Pub/Sub (Phase 2C)

- **`pubsub`** creates the dev **topics** only: `runsheet-email`, `runsheet-contact-form`,
  `runsheet-analytics`, `runsheet-workspace-events` (flat `runsheet-` prefix — dev/prd are separate projects, so no collision).
  Depends only on `project-services` (the `pubsub` API).
- **No subscriptions, DLQs, or IAM yet.** Push subscriptions need the `worker` Cloud Run service; the `api-runtime`
  topic-scoped `roles/pubsub.publisher` and the `pubsub-push` `roles/run.invoker` grants are deferred to the Cloud Run /
  integration phase. the `@runsheet/pubsub` publisher + GCP push consumer are implemented in code, with subscriptions/IAM the remaining integration step — see
  [pubsub-worker.md](../../docs/pubsub-worker.md) and [ADR 0008](../../adr/0008-adopt-pubsub-push-as-async-target.md).
