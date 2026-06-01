# IAM & Service Accounts

Least privilege everywhere. No broad `owner`/`editor`. No long-lived JSON keys — CI uses GitHub OIDC/WIF.

> **Updated by [ADR 0010](../adr/0010-separate-marketing-and-dashboard.md):** there is no Cloud Run `web` service, so
> **`web-runtime` is being retired**. It is still listed below because the applied `dev` `iam`/`secrets` stacks
> reference it; removing the SA (a destroy, with the `ORIGIN_SHARED_SECRET`/`INTERNAL_API_TOKEN` grants) is a deliberate
> follow-up, not part of this change.

## 1. Service accounts (Decided)

| Identity | Project | Purpose | Key roles (illustrative, scope tightly) |
| --- | --- | --- | --- |
| `github-deploy` | shared (+ env via impersonation) | CI deploy identity (OIDC) | Push to Artifact Registry; apply Cloud Run/Terraform in target env; maybe run migrations. **No** owner/editor. |
| `api-runtime` | dev / prd | `api` Cloud Run runtime | Read required secrets; connect Cloud SQL; **publish** Pub/Sub; read R2-credential secret. |
| `web-runtime` *(retiring — see ADR 0010)* | dev / prd | _was_ the `web` Cloud Run runtime | Read `INTERNAL_API_TOKEN` (+ origin-header secret). Pending removal from the `iam`/`secrets` stacks. |
| `worker-runtime` | dev / prd | `worker` Cloud Run runtime | Read required secrets; connect Cloud SQL; **process Pub/Sub-delivered requests**; read R2/email secrets. (No Pub/Sub Subscriber role needed for push.) |
| `pubsub-push` | dev / prd | Identity Pub/Sub uses to push | `roles/run.invoker` **only** on the `worker` service. |

Plus: the Cloud Run **service agents** in dev/prd need **Artifact Registry Reader** on the shared repo
([gcp-projects.md](gcp-projects.md)).

## 2. Least-privilege matrix (Decided)

| Capability | `api-runtime` | `web-runtime` | `worker-runtime` |
| --- | :-: | :-: | :-: |
| Read its own secrets | ✅ | ✅ (token only) | ✅ |
| Connect Cloud SQL | ✅ | ❌ | ✅ |
| Publish to Pub/Sub | ✅ | ❌* | ❌ |
| Process Pub/Sub-delivered requests† | ❌ | ❌ | ✅ |
| R2 access (via secret) | ✅ | ❌ | ✅ |

\* `web-runtime` gets Pub/Sub publish **only** if `web` ever directly publishes analytics/contact events. Default: no.

† Push *invocation* is authorized by the dedicated **`pubsub-push`** SA's `roles/run.invoker` on the `worker` service —
**not** by a `worker-runtime` permission. The worker runtime simply handles the inbound HTTP request; it needs no
Pub/Sub Subscriber role for push delivery.

## 3. Deploy identity scope (Decided)

`github-deploy` authenticates via **Workload Identity Federation** from GitHub Actions — no service-account JSON keys
stored anywhere. It impersonates per-environment deploy permissions; prd actions are additionally gated by GitHub
Environment approval ([ci-cd.md](ci-cd.md)).

```mermaid
flowchart LR
  gha[GitHub Actions] -->|OIDC token| wif[Workload Identity Federation]
  wif -->|impersonate| gd[github-deploy SA]
  gd -->|push| ar[Artifact Registry - shared]
  gd -->|apply| run[Cloud Run - dev/prd]
```

## 4. Principles (Decided)

- Separate runtime SA per service — a compromised service can't use another's permissions.
- Grant on the **specific resource** (this secret, this service), not project-wide, wherever the platform allows.
- Pub/Sub push uses a dedicated identity with **only** `run.invoker` on `worker`.
- **Do not grant Pub/Sub Subscriber-style permissions for push delivery** — the push SA's `run.invoker` is sufficient.
  Subscriber is only needed if a future **pull-based** worker is introduced.
- Revisit and prune grants whenever a service's needs change.
