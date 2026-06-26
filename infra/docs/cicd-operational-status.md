# CI/CD operational status (Phase 0 note)

Status + handoff for completing the CI/CD operational setup. Written 2026-06-26. Confirms what is
already implemented, records the secret-model decision, and lists the operator-only actions that
remain (which cannot be performed from the engineering environment).

## Architecture (unchanged — do not rebuild)

- Runtime: two **Cloud Run** services, `api` and `worker`, deployed **independently** by digest.
- Static frontends: **Cloudflare Pages** (`web`, `dashboard`).
- IaC: **OpenTofu** engine + **Terragrunt** live stacks; **GCS** remote state.
- Identity: **GitHub OIDC / Workload Identity Federation** — no long-lived JSON keys.
- Environments: **`dev`** (shared cloud integration/test) and **`prd`** (production); local dev is separate.
- Promotion: `prd` is promoted from the **currently tested dev runtime digest, per service** — no rebuild.

## Already implemented (confirmed against the repo)

| Required behavior | Where |
| --- | --- |
| Affected-service dev deploy (build only what changed; config-only reuses current digest) | [`deploy.yml`](../../.github/workflows/deploy.yml) (dorny/paths-filter) |
| Per-service prd promotion from current dev digest, **no rebuild/push** | [`release-production.yml`](../../.github/workflows/release-production.yml) |
| `resolve` runs in `environment: dev`; `deploy` in `environment: prd` (approval gate) | release-production.yml |
| `migrate` defaults **false**; runs only when api is promoted **and** opted in | release-production.yml |
| api & worker promotable from **different** source SHAs | release-production.yml (`resolve-image-digest.sh current dev <svc>` per service) |
| Reviewed secret change → Secret Manager version → revision roll, **no rebuild** | [`sync-secrets.yml`](../../.github/workflows/sync-secrets.yml) + `roll-cloud-run.sh` |
| No secret payloads in Terraform state (containers + IAM only) | [`modules/secrets`](../modules/secrets) |
| Plan vs deploy identity split | [`infra-plan.yml`](../../.github/workflows/infra-plan.yml) / [`infra-apply.yml`](../../.github/workflows/infra-apply.yml), [iam.md](iam.md) |
| Cloud Run revision annotations (`runsheet.events/*`) | the 4 `cloud-run-*` stacks + `cloud-run-service` module |

## Secret model decision (Decided)

**Keep SOPS as the default reviewed secret-change path.** The earlier "prefer removal of the mandatory
SOPS sync" direction was **explicitly overridden** — `#20` already hardened SOPS → KMS → Secret Manager
→ revision roll, and it meets every hard constraint. The canonical model is in
[secrets-sops.md §1](secrets-sops.md):

- SOPS/Git = reviewed source of intended secret values.
- Secret Manager = runtime source of truth consumed by Cloud Run.
- Terraform owns containers, IAM, Cloud Run secret references, and revision metadata — never payloads/versions.
- Direct Secret Manager edits are **break-glass only**, followed by a manual roll and a SOPS reconciliation PR.

## What this change set adds

- **roll-service.yml** — a manual roll for **config / break-glass-secret / manual** rolls of one service
  (reuses the current digest; no build/push/SOPS/SM-write; prd approval-gated). Fills the
  `config-revision` / `deploy-kind` annotation path that was wired but had no manual trigger.
- **Docs** — this status note, the [operator setup checklist](operator-setup-checklist.md), an expanded
  per-service [rollback runbook](operations.md), and the secret-model wording above.

## Remaining operator-only actions (NOT performed by the agent)

These need real GCP/GitHub credentials and/or a live GitHub Actions run; they are documented, not executed:

1. **GitHub config** — repo/Environment vars + secrets + the dev/prd Environments → [operator-setup-checklist.md](operator-setup-checklist.md).
2. **GCP bootstrap** — `tofu -chdir=infra/bootstrap init/plan/apply`, then wire outputs into GitHub.
3. **Secret values** — create real Secret Manager versions (via SOPS + `sync-secrets.yml`).
4. **Live validation** — dev deploy (api/worker/config/secret), prd promotion (api/worker/all/migrate), infra plan/apply, rollback drills. Validate in **GitHub Actions with real Environments** — `act` cannot emulate OIDC, Environment approval, env-scoped vars, or live Cloud Run reads.

No live GCP behavior has been verified here. Mark each scenario validated only after a real run.
