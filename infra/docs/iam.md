# IAM & Service Accounts

Least privilege everywhere. No broad `owner`/`editor`. No long-lived JSON keys — CI uses GitHub OIDC/WIF.

> **Updated by [ADR 0010](../adr/0010-separate-marketing-and-dashboard.md):** there is no Cloud Run `web` service, so
> the former `web-runtime` service account has been removed from the live `iam` stacks.

## 1. Service accounts (Decided)

| Identity | Project | Purpose | Key roles (illustrative, scope tightly) |
| --- | --- | --- | --- |
| `github-deploy` | shared (+ env via impersonation) | CI deploy/apply identity (OIDC) | Push to Artifact Registry; apply Cloud Run/foundation Terraform in target env; run migrations. **No** owner/editor. |
| `github-plan` | shared (+ env via impersonation) | CI **read-only** plan identity (OIDC) | `roles/viewer` on dev/prd + `storage.objectViewer` on the state bucket. **Plan only — never applies.** |
| `api-runtime` | dev / prd | `api` Cloud Run runtime | Read required secrets; connect Cloud SQL; **publish** Pub/Sub; read R2-credential secret. |
| `worker-runtime` | dev / prd | `worker` Cloud Run runtime | Read required secrets; connect Cloud SQL; **process Pub/Sub-delivered requests**; read R2/email secrets. (No Pub/Sub Subscriber role needed for push.) |
| `pubsub-push` | dev / prd | Identity Pub/Sub uses to push | `roles/run.invoker` **only** on the `worker` service. |

Plus: the Cloud Run **service agents** in dev/prd need **Artifact Registry Reader** on the shared repo
([gcp-projects.md](gcp-projects.md)).

## 2. Least-privilege matrix (Decided)

| Capability | `api-runtime` | `worker-runtime` |
| --- | :-: | :-: |
| Read its own secrets | ✅ | ✅ |
| Connect Cloud SQL | ✅ | ✅ |
| Publish to Pub/Sub | ✅ | ❌ |
| Process Pub/Sub-delivered requests† | ❌ | ✅ |
| R2 access (via secret) | ✅ | ❌ |

† Push *invocation* is authorized by the dedicated **`pubsub-push`** SA's `roles/run.invoker` on the `worker` service —
**not** by a `worker-runtime` permission. The worker runtime simply handles the inbound HTTP request; it needs no
Pub/Sub Subscriber role for push delivery.

## 3. CI identities: plan vs apply (Decided)

Two GitHub-Actions identities, both via **Workload Identity Federation** (no JSON keys), split by privilege:

- **`github-deploy`** (mutating) — builds/pushes images and **applies** Cloud Run + foundation Terraform in the target
  env. Used by `deploy.yml`, `infra-apply.yml`, `sync-secrets.yml`, and the production release workflow.
- **`github-plan`** (read-only) — used by `infra-plan.yml` for PR previews. **It can never apply**: only `roles/viewer`
  on dev/prd + `storage.objectViewer` on the state bucket (the bucket grant is created by `infra/bootstrap`).

prd mutations (apply / migrate / deploy / secret-sync) are additionally gated by **GitHub Environment approval**
([ci-cd.md](ci-cd.md)); a plan needs no approval because it cannot change anything.

```mermaid
flowchart LR
  gha[GitHub Actions] -->|OIDC token| wif[Workload Identity Federation]
  wif -->|impersonate| gd[github-deploy SA]
  gd -->|push| ar[Artifact Registry - shared]
  gd -->|apply| run[Cloud Run - dev/prd]
```

### Foundation-apply roles for `github-deploy` (operator-granted)

`infra-apply.yml` applies the foundation stacks, so the deploy SA needs admin on those resources in the target project.
Grant per-project (dev/prd), the least-broad that works — e.g.:

| Stack | Role(s) on the env project |
| --- | --- |
| project-services | `roles/serviceusage.serviceUsageAdmin` |
| network | `roles/compute.networkAdmin`, `roles/servicenetworking.networksAdmin` |
| cloud-sql | `roles/cloudsql.admin` |
| secrets (containers + IAM) | `roles/secretmanager.admin` |
| pubsub | `roles/pubsub.admin` |
| iam (runtime SAs) | `roles/iam.serviceAccountAdmin` + `roles/resourcemanager.projectIamAdmin` (scope tightly) |
| cloud-run (deploy.yml) | `roles/run.admin` + `roles/iam.serviceAccountUser` |
| secret payloads (sync-secrets) | `roles/secretmanager.secretVersionAdder` (+ optional `secretAccessor` for value dedup) |

These project-level grants are **not** codified here (they depend on real project IDs, and the repo defers cross-cutting
grants to the env stacks). Apply them via a small per-env `ci-iam` grants stack or `gcloud` during bootstrap.

> **Deferred (documented):** per-environment *split* deploy SAs (`github-deploy-dev` / `github-deploy-prd`) and
> per-workload IaC SAs. The current single `github-deploy` impersonated for both envs — with prd gated by Environment
> approval — is adequate for a small SaaS. Revisit if dev↔prd blast-radius isolation becomes a requirement.

## 4. Principles (Decided)

- Separate runtime SA per service — a compromised service can't use another's permissions.
- Grant on the **specific resource** (this secret, this service), not project-wide, wherever the platform allows.
- Pub/Sub push uses a dedicated identity with **only** `run.invoker` on `worker`.
- **Do not grant Pub/Sub Subscriber-style permissions for push delivery** — the push SA's `run.invoker` is sufficient.
  Subscriber is only needed if a future **pull-based** worker is introduced.
- Revisit and prune grants whenever a service's needs change.
