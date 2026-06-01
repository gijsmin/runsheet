# GCP Projects

**Decided:** three projects. Placeholders below — real IDs are chosen at bootstrap and never committed here.

| Project (placeholder) | Role |
| --- | --- |
| `runsheet-shared` | Cross-environment infrastructure shared by dev and prd. |
| `runsheet-dev` | Dev runtime. |
| `runsheet-prd` | Prd runtime. |

## 1. What lives where

| Resource | `shared` | `dev` | `prd` |
| --- | :---: | :---: | :---: |
| Artifact Registry (Docker repo) | ✅ | — | — |
| Terraform state bucket (GCS) | ✅ | — | — |
| GitHub OIDC / Workload Identity Federation | ✅ | — | — |
| SOPS KMS key(s) | ✅ | — | — |
| Cloud Run `api` / `worker` | — | ✅ | ✅ |
| Cloud SQL (Postgres) | — | ✅ | ✅ |
| Pub/Sub topics + subscriptions | — | ✅ | ✅ |
| Secret Manager (secret containers + versions) | — | ✅ | ✅ |
| Runtime service accounts | — | ✅ | ✅ |
| VPC + private service access | — | ✅ | ✅ |
| Cloud Logging + Monitoring | — | ✅ | ✅ |

**Decided:** the shared project holds nothing customer-facing and nothing environment-specific. Dev and prd are
mirror images at different sizes.

## 2. Cross-project access (Decided)

Only two cross-project grants are expected:

1. **Artifact Registry Reader** — the Cloud Run service agents in `dev` and `prd` need read access to the Docker repo
   in `shared` to pull images.
2. **Deploy identity** — the `github-deploy` identity (via OIDC) needs push to the `shared` Artifact Registry and
   deploy rights into the target env project. See [iam.md](iam.md).

```mermaid
flowchart LR
  subgraph shared[runsheet-shared]
    ar[Artifact Registry]
    state[(TF state)]
    oidc[OIDC / WIF]
  end
  subgraph dev[runsheet-dev]
    devrun[Cloud Run x2 (api, worker)]
  end
  subgraph prd[runsheet-prd]
    prodrun[Cloud Run x2 (api, worker)]
  end
  gha[GitHub Actions] -->|OIDC| oidc
  gha -->|push image| ar
  devrun -->|pull image| ar
  prodrun -->|pull image| ar
```

## 3. Region

**Decided:** `europe-west4` for all GCP resources (matches the Artifact Registry region and Cloudflare R2 EU
jurisdiction for data residency). Single region for beta; multi-region is [deferred](open-questions.md).

## 4. API enablement (per project, Tentative list)

Enabled by Terraform per project as stacks need them — illustrative, not exhaustive:

- `shared`: `artifactregistry`, `iam`, `iamcredentials`, `sts`, `cloudkms`, `storage`.
- `dev` / `prd`: `run`, `sqladmin`, `pubsub`, `secretmanager`, `compute` (VPC), `servicenetworking`, `logging`,
  `monitoring`.
