# Dev environment

The dev environment contains the current GCP runtime foundation: project APIs, runtime service accounts, Secret Manager
containers, VPC + Private Service Access, Cloud SQL, Pub/Sub topics/subscriptions, and the `api`/`worker` Cloud Run
services. The marketing and dashboard frontends are Cloudflare Pages, not Cloud Run
([implementation-roadmap.md](../../docs/implementation-roadmap.md)).

## Required inputs (`env.hcl`)

All are **placeholders** today; set real values (no secrets) before applying:

| Local | Meaning | Source |
| --- | --- | --- |
| `project_id` | Dev runtime project | your dev project (e.g. `ado-dev`) |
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
2. **`iam`** — creates the runtime service accounts (identities only).
3. **`secrets`** — creates secret containers and grants each SA access to only the secrets it needs (depends on `iam`).
4. **`network`** — VPC + regional subnet + Private Service Access (PSA range + service networking connection); no NAT,
   LB, or VPC connector (depends on `project-services`).
5. **`cloud-sql`** — Postgres instance + app database (private runtime path, proxy-only public migration path; depends
   on `network` and `project-services`).
6. **`pubsub`** — Pub/Sub topics and publisher IAM.
7. **`cloud-run-api` / `cloud-run-worker`** — runtime services, each deployed by digest from CI.
8. **`pubsub-worker-subscriptions`** — push subscriptions from handled Pub/Sub channels to the worker.

```sh
cd infra/live/dev
terragrunt run --all -- plan
terragrunt run --all -- apply
# or per stack in order:
# project-services -> iam -> secrets -> network -> cloud-sql -> pubsub
# -> cloud-run-api/cloud-run-worker -> pubsub-worker-subscriptions
```

Full order from scratch: **bootstrap → dev/project-services → dev/iam → dev/secrets → dev/network → dev/cloud-sql → dev/pubsub → dev/cloud-run-api/dev/cloud-run-worker → dev/pubsub-worker-subscriptions**.

## Service accounts (`iam` stack)

| SA | Purpose | Roles granted **now** | Roles deferred to later stacks |
| --- | --- | --- | --- |
| `api-runtime` | api Cloud Run | (none) | secret access (secrets stack) · Cloud SQL client · Pub/Sub publisher |
| `worker-runtime` | worker Cloud Run | (none) | secret access (secrets stack) · Cloud SQL client |
| `pubsub-push` | Pub/Sub → worker push identity | (none) | `roles/run.invoker` on the **worker service only** |

Identities are created here; **resource-scoped roles are granted by the stack that owns the resource** (least privilege).
`roles/cloudsql.client` for `api-runtime`/`worker-runtime` is granted by the runtime path that needs it.

## Secrets (`secrets` stack) — containers only, no payloads

Terraform creates the **containers and access IAM** only. Values are synced separately (SOPS → Secret Manager) by CI;
nothing secret is in Terraform or state ([secrets-sops.md](../../docs/secrets-sops.md)).

Per-secret access (who can read what):

| Secret | api | worker |
| --- | :-: | :-: |
| `DATABASE_URL` | ✅ | ✅ |
| `TOKEN_SECRET` | ✅ | ❌ |
| `EMAIL_CHANGE_CANCEL_TOKEN_SECRET` | ✅ | ❌ |
| `GOOGLE_CLIENT_SECRET` | ✅ | ❌ |
| `STRIPE_SECRET_KEY` | ✅ | ✅ |
| `STRIPE_WEBHOOK_SECRET` | ✅ | ❌ |
| `MAIL_RECIPIENT_HASH_SECRET` | ✅ | ❌ |
| `MAIL_INTERNAL_HMAC_SECRET` | ✅ | ❌ |
| `MAIL_OUTBOX_BODY_ENCRYPTION_KEY` | ✅ | ✅ |
| `RESEND_API_KEY` | ❌ | ✅ |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | ✅ | ❌ |

Secret replication defaults to **user-managed `europe-west4`** for EU data residency.

## Network & Cloud SQL

- **`network`** creates the VPC, a regional subnet, and Private Service Access. The Cloud Run stacks consume the subnet
  for Direct VPC egress to Cloud SQL.
- **`cloud-sql`** creates Postgres plus the app database. Runtime uses private IP; CI migrations use the Cloud SQL Auth
  Proxy through public IPv4 with no authorized networks. Dev sizing per [cloud-sql.md](../../docs/cloud-sql.md) §1
  (`db-f1-micro`, `POSTGRES_18`, 10 GiB `PD_SSD`, `ZONAL`, backups off, PITR off, `deletion_protection = false`).
- **DB user/password are deliberately not Terraform-managed** — that would put the credential in Terraform state. No
  `google_sql_user` / `random_password` exists. The user is bootstrapped out-of-band; the password and `DATABASE_URL`
  are synced via **SOPS → Secret Manager** (the `DATABASE_URL` container lives in the `secrets` stack). See
  [secrets-sops.md](../../docs/secrets-sops.md).

## Pub/Sub

- **`pubsub`** creates the dev topics: `email`, `contact-form`, `analytics`, `workspace-events`, and `dead-letter`.
- **`pubsub-worker-subscriptions`** creates push subscriptions for handled channels after the worker Cloud Run service
  exists. The `@runsheet/pubsub` registry ↔ Terraform guard keeps topics/subscriptions aligned — see
  [pubsub-worker.md](../../docs/pubsub-worker.md) and [ADR 0008](../../adr/0008-adopt-pubsub-push-as-async-target.md).
