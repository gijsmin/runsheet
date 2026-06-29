# Runsheet Infrastructure

Target hosting, deployment, release, and secrets strategy for Runsheet on **GCP + Cloudflare**.

> **Status: substantially implemented.** Terraform modules + Terragrunt stacks exist for bootstrap, the GCP `dev` and
> `prd` foundations, Cloud Run API/worker, Cloud SQL, Pub/Sub, secrets, and the Cloudflare Pages/DNS/R2 stacks. The
> deploy, **secret-sync**, **infra-apply**, and **production-promotion** workflows all exist, and CI validates Docker
> builds, migration safety, and changesets. Remaining operator steps: create the real GCP project + run `bootstrap`,
> populate the SOPS secrets with live KMS, and (optional) the `apps/external` Pages stack. See
> [`docs/implementation-roadmap.md`](docs/implementation-roadmap.md) for build order.

## How to read these docs

Start with [`overview.md`](docs/overview.md) for the target architecture, then [`implementation-roadmap.md`](docs/implementation-roadmap.md)
for sequencing. The remaining docs go deep per topic. ADRs record the decisions; the docs hold the detail.

Every doc tags claims with a confidence level:

| Marker | Meaning |
| --- | --- |
| **Decided** | We intend to build it this way. Change via a new ADR. |
| **Tentative** | Current preference, likely to change once we hit real constraints. |
| **Deferred** | Explicitly out of scope for now; documented so we don't re-litigate it. |

Anything not yet built is described in the present-tense **target** with the current repo reality called out next to it.

## Docs

| Doc | Covers |
| --- | --- |
| [overview.md](docs/overview.md) | Target architecture, service topology, request/data flow. |
| [implementation-roadmap.md](docs/implementation-roadmap.md) | Phase 0–7 build order; each phase independently shippable. |
| [environments.md](docs/environments.md) | `dev` / `prd` / `shared` model and image promotion. |
| [gcp-projects.md](docs/gcp-projects.md) | The three GCP projects and what lives in each. |
| [networking.md](docs/networking.md) | Cloudflare front door, VPC/private IP, Direct VPC egress, ingress limits. |
| [cloud-run.md](docs/cloud-run.md) | `api`/`worker` sizing, probes, env/secret wiring, bootstrap image. |
| [cloud-sql.md](docs/cloud-sql.md) | Postgres tiers (dev → beta → first-customers → event-critical), backups, PITR. |
| [pubsub-worker.md](docs/pubsub-worker.md) | `@runsheet/pubsub` (GCP Pub/Sub push) — current + target; work classification; DLQ. |
| [internal-api-and-ssr.md](docs/internal-api-and-ssr.md) | `web`↔`api` internal calls + SSR slug resolution — **superseded** by [ADR 0010](adr/0010-separate-marketing-and-dashboard.md) (the dashboard resolves slugs client-side). |
| [secrets-sops.md](docs/secrets-sops.md) | SOPS in Git, KMS, Secret Manager runtime delivery, version behavior. |
| [terraform-terragrunt.md](docs/terraform-terragrunt.md) | Bootstrap sequence, module/live layout, state boundaries, image fallback. |
| [ci-cd.md](docs/ci-cd.md) | CI today + planned deploy/release/secret-sync workflows and responsibilities. |
| [releases-and-versioning.md](docs/releases-and-versioning.md) | Changesets, release types, image-tag/version/digest mapping. |
| [docker-images.md](docs/docker-images.md) | Production Dockerfiles (`api`/`worker`): Distroless Node 24, Turbo prune, runtime + caveats. |
| [cloudflare-pages.md](docs/cloudflare-pages.md) | Marketing + dashboard on Cloudflare Pages: direct upload, custom domains, per-env build, caching, rollback. |
| [iam.md](docs/iam.md) | Deploy and runtime service accounts; least-privilege table. |
| [cost-strategy.md](docs/cost-strategy.md) | Cost levers and per-environment monthly estimates. |
| [observability.md](docs/observability.md) | Baseline dashboards and alerts to add later. |
| [operations.md](docs/operations.md) | Migrations, rollback, deploy ordering, event-night runbook. |
| [open-questions.md](docs/open-questions.md) | Tentative and deferred decisions still to be made. |

## ADRs

| ADR | Decision |
| --- | --- |
| [0001](adr/0001-use-gcp-cloudflare.md) | Host on GCP, put Cloudflare in front. |
| [0002](adr/0002-use-cloud-run-not-kubernetes.md) | Cloud Run for `api` + `worker`; no GKE/Kubernetes. *(Amended by 0010.)* |
| [0003](adr/0003-use-cloud-sql-not-self-hosted-postgres.md) | Managed Cloud SQL, not self-hosted Postgres. |
| [0004](adr/0004-use-sops-secret-manager.md) | SOPS in Git for editing; Secret Manager for runtime. |
| [0005](adr/0005-use-terraform-terragrunt.md) | Terraform modules + Terragrunt live stacks, GCS remote state. *(Engine refined by 0012.)* |
| [0006](adr/0006-deploy-cloud-run-through-terraform-with-no-deployment-manifest.md) | Deploy Cloud Run image + config through Terraform; no deployment manifest. |
| [0007](adr/0007-use-changesets-for-release-prs.md) | Changesets for versioning/release PRs; prd stays approval-gated. |
| [0008](adr/0008-adopt-pubsub-push-as-async-target.md) | Pub/Sub push is the target async model (directional, non-urgent). |
| [0009](adr/0009-ssr-web-on-cloud-run.md) | ~~SSR `web` on Cloud Run~~ — **superseded by [0010](adr/0010-separate-marketing-and-dashboard.md)**. |
| [0010](adr/0010-separate-marketing-and-dashboard.md) | Marketing + dashboard are separate, static **Cloudflare Pages**; only `api` + `worker` run on Cloud Run. |
| [0011](adr/0011-keep-dev-prd-environment-naming.md) | Keep `dev` / `prd` naming (brief `test`→`dev`, `production`→`prd`); local dev is separate. |
| [0012](adr/0012-use-opentofu-as-iac-engine.md) | OpenTofu is the IaC engine; Terragrunt retained. *(Refines 0005.)* |

## Conventions

- **Environments:** `dev` (shared cloud integration/test) and `prd` (production); local dev is separate. External
  briefs that say `test` / `production` map to `dev` / `prd` — see [ADR 0011](adr/0011-keep-dev-prd-environment-naming.md).
- **Engine:** OpenTofu, orchestrated by Terragrunt — see [ADR 0012](adr/0012-use-opentofu-as-iac-engine.md). Run stacks
  with `terragrunt …` (engine pinned to `tofu` in [`live/root.hcl`](live/root.hcl)); format with `tofu fmt`.

## Guardrails for this directory

- No real secrets, credentials, API keys, or live project IDs. Identifiers like `ado-shared`, `<shared-project>`,
  and `europe-west4` are **placeholders/examples**.
- Code and config snippets are **illustrative**, not runnable scripts.
- No `latest` image tags anywhere — deploy by digest (see [releases-and-versioning.md](docs/releases-and-versioning.md)).

## Repo reality (today, 2026-06-26)

The repo has production Dockerfiles for `apps/api` and `apps/worker`, Cloud Run stacks under `infra/live/*/cloud-run-*`,
**symmetric `dev`/`prd`** Terragrunt foundations, Cloudflare Pages stacks for `apps/web` and `apps/dashboard`, and deploy
workflows under `.github/workflows/`. CI is `.github/workflows/ci.yml` (quality gate + integration + production smoke).
Async messaging goes through **`@runsheet/pubsub`** (GCP Pub/Sub push); the worker runs the email and billing **outbox
backstop workers** and the **over-limit reconciliation** worker (`apps/worker/src/server.ts`), while the domain-event
relay remains inactive pending producers — see [pubsub-worker.md](docs/pubsub-worker.md).
