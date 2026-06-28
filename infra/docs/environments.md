# Environments

Three GCP projects: `shared`, `dev`, `prd`. Each is a hard isolation boundary. (Project layout detail lives in
[gcp-projects.md](gcp-projects.md); this doc is about the environment model and how code moves between them.)

## 1. Environments at a glance

| Environment | GCP project (placeholder) | Purpose | Deploy trigger | Approval |
| --- | --- | --- | --- | --- |
| `shared` | `ado-shared` | Cross-env infra: Artifact Registry, Terraform state, OIDC/WIF, SOPS KMS | Manual / rare | n/a |
| `dev` | `ado-dev` | Integration + internal testing | Auto on push to `main` | None |
| `prd` | `ado-prd` | Customer-facing | Version Packages PR merge → deploy *candidate* | **Required** before any apply (GitHub Environment) |

**Decided:** separate projects per environment (not one project with prefixes). Cleaner IAM blast radius, quotas, and
billing visibility.

> **Prd is approval-gated, not automatic.** Merging the Version Packages PR creates a **production deploy candidate**.
> The production workflow may start automatically, but it **must pause before any prd plan/apply/deploy step** behind
> **GitHub Environment approval**. No prd Terraform apply, migration, or Cloud Run revision update happens without
> approval. Release-PR merge = *candidate*; approval = *permission to deploy*.

## 2. Image promotion (Decided)

The same Docker image digest flows dev → prd. We do **not** rebuild for prd unless absolutely necessary.

```mermaid
flowchart LR
  pr[Feature PR + changeset] --> main[Merge to main]
  main --> devimg[Build sha-tagged image\nin shared Artifact Registry]
  devimg --> devdeploy[Deploy dev by digest]
  main --> verpr[Changesets opens/updates\nVersion Packages PR]
  verpr --> relmerge[Merge release PR]
  relmerge --> vertag[Tag same digest with\npackage.json version]
  vertag --> approve{Prd approval}
  approve -->|approved| proddeploy[Deploy prd by digest]
```

Artifact Registry, image tags, and version mapping are detailed in [releases-and-versioning.md](releases-and-versioning.md).
The **initial rule is strict promotion** of the existing `sha-<git-sha>` image (no rebuild on release); the open detail is
exactly how the release workflow locates and verifies that source image — see
[releases-and-versioning.md](releases-and-versioning.md) §5 and [open-questions.md](open-questions.md).

## 3. Config per environment (Decided)

- **Non-secret config** (CPU/memory/concurrency, min/max instances, timeouts, safe feature flags) lives in Terraform
  variables per environment and is visible in `terraform plan`.
- **Secret values** never live in Terraform. They are synced from SOPS to Secret Manager and referenced by name. See
  [secrets-sops.md](secrets-sops.md).

## 4. What differs between dev and prd

| Dimension | dev | prd (beta) |
| --- | --- | --- |
| Cloud Run min instances | 0 (scale to zero) | `api` 1; `worker` **1 during beta** → 0 only after Pub/Sub+Scheduler migration (see [cloud-run.md](cloud-run.md)). Frontends are Cloudflare Pages, not Cloud Run. |
| Cloud SQL tier | `db-f1-micro`, no HA, backups off/minimal | `db-g1-small`, single-zone, backups on |
| Secret sync | auto on `main` when dev secrets change | manual / protected workflow |
| Approval to deploy | none | required |

Full sizing tables: [cloud-run.md](cloud-run.md) and [cloud-sql.md](cloud-sql.md).

## 5. Deferred

- A `staging` environment. Not needed for beta; dev plus prd-with-approval is enough. Revisit if pre-prd verification
  becomes a bottleneck.
- Per-customer / per-region project isolation. Out of scope until customer requirements demand it.

## API custom domain

The API Cloud Run service is reachable at `api.<domain>` (`api.dev.runsheet.events`, `api.runsheet.events`) via a Cloud Run domain mapping with a Google-managed certificate; the Pages apps use `VITE_API_URL=https://api.<domain>`. See [cloud-run-domain-mapping.md](cloud-run-domain-mapping.md) (note its one-time Search Console verification prerequisite).
