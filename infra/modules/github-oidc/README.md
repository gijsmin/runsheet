# Module: github-oidc

Sets up **keyless** GitHub Actions → GCP auth via Workload Identity Federation, and a **deploy service account** that CI
impersonates. No service-account JSON keys are ever created (see [ADR 0004](../../adr/0004-use-sops-secret-manager.md) and
[secrets-sops.md](../../docs/secrets-sops.md)).

Creates:

- A Workload Identity **Pool** and **Provider** for `token.actions.githubusercontent.com`.
- An **attribute condition** restricting the provider to **this repository only** (`assertion.repository == "<org>/<repo>"`).
- A **deploy service account**.
- A `roles/iam.workloadIdentityUser` binding that lets the restricted GitHub principal impersonate the deploy SA. With
  `allowed_branch` set, only that branch can impersonate.

This module does **not** grant the deploy SA any resource roles. Grant those, scoped to specific resources, where the
resources are defined (the bootstrap stack grants Artifact Registry writer, state-bucket objectAdmin, and SOPS KMS
decrypt). Broader per-environment apply permissions are granted later by the dev/prd stacks — keep this SA least-privilege.

## Usage

```hcl
module "github_oidc" {
  source = "../modules/github-oidc"

  project_id     = "runsheet-shared" # example placeholder
  github_org     = "your-github-org"  # example placeholder
  github_repo    = "runsheet"        # example placeholder
  allowed_branch = "main"             # optional, recommended for deploy workflows
}
```

In a workflow (illustrative, not created here):

```yaml
# - uses: google-github-actions/auth@v2
#   with:
#     workload_identity_provider: <module output: workload_identity_pool_provider_name>
#     service_account: <module output: deploy_service_account_email>
```

## Inputs

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `project_id` | string | — | Shared project. |
| `pool_id` | string | `github-pool` | WIF pool ID. |
| `pool_display_name` | string | `GitHub Actions` | Pool display name. |
| `provider_id` | string | `github-oidc` | WIF provider ID. |
| `github_org` | string | — | Repo owner (placeholder). |
| `github_repo` | string | — | Repo name (placeholder). |
| `service_account_id` | string | `github-deploy` | Deploy SA account ID. |
| `service_account_display_name` | string | `GitHub Actions deploy` | Deploy SA display name. |
| `allowed_branch` | string | `null` | Restrict impersonation to one branch; null = any ref in the repo. |

## Outputs

| Name | Description |
| --- | --- |
| `workload_identity_pool_id` | Pool ID. |
| `workload_identity_pool_provider_name` | Full provider name for `google-github-actions/auth`. |
| `deploy_service_account_email` | Deploy SA email. |
| `deploy_service_account_member` | `serviceAccount:<email>` for scoped role grants. |
