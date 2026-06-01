# Module: secrets

Creates **Secret Manager secret containers only** — never versions or payload values ([ADR 0004](../../adr/0004-use-sops-secret-manager.md),
[secrets-sops.md](../../docs/secrets-sops.md)). For each secret it grants `roles/secretmanager.secretAccessor` to the
specific members that need it, scoped to that one secret (least privilege).

> **No secret values are ever in Terraform or state.** Values are synced separately (SOPS → Secret Manager) by CI as new
> secret versions. Runtime services read them at `latest`.

Replication defaults to **user-managed in `europe-west4`** for EU data residency; pass `replication_locations = []` for
automatic (Google-managed) replication.

## Usage

```hcl
module "secrets" {
  source = "../modules/secrets"

  project_id = "runsheet-dev" # example placeholder
  secrets = {
    "DATABASE_URL"       = { accessor_members = ["serviceAccount:api-runtime@runsheet-dev.iam.gserviceaccount.com"] }
    "INTERNAL_API_TOKEN" = { accessor_members = ["serviceAccount:web-runtime@runsheet-dev.iam.gserviceaccount.com"] }
  }
}
```

## Inputs

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `project_id` | string | — | Owning project. |
| `secrets` | map(object) | — | `secret_id => { accessor_members?, labels? }`. Container only. |
| `replication_locations` | list(string) | `["europe-west4"]` | User-managed replicas; `[]` = automatic. |

## Outputs

| Name | Description |
| --- | --- |
| `secret_ids` | Sorted list of created secret IDs. |
| `secret_names` | `secret_id => full resource name`. |
