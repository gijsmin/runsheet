# Module: tfstate

Creates the GCS bucket used for Terraform remote state, with **versioning**, **uniform bucket-level access**, and
**public access prevention** enforced. Grants bucket-scoped `roles/storage.objectAdmin` to any members you pass (e.g. the
CI deploy service account) — never project-wide.

One bucket holds all stack states, separated by `prefix` (see [terraform-terragrunt.md](../../docs/terraform-terragrunt.md)
§3). The bootstrap stack itself starts on **local** state and creates this bucket; later stacks use it as their backend.

## Usage

```hcl
module "tfstate_bucket" {
  source = "../modules/tfstate"

  project_id           = "runsheet-shared"          # example placeholder
  name                 = "runsheet-shared-tfstate"  # globally unique
  location             = "europe-west4"
  object_admin_members = ["serviceAccount:github-deploy@runsheet-shared.iam.gserviceaccount.com"] # example
}
```

## Inputs

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `project_id` | string | — | Owning project. |
| `name` | string | — | Globally-unique bucket name. |
| `location` | string | `europe-west4` | Bucket location. |
| `enable_versioning` | bool | `true` | Keep object history. |
| `force_destroy` | bool | `false` | Allow deleting a non-empty bucket. |
| `object_admin_members` | list(string) | `[]` | Members granted bucket-scoped `objectAdmin`. |
| `noncurrent_version_retention_days` | number | `null` | Prune archived versions older than N days (null = keep all). |

## Outputs

| Name | Description |
| --- | --- |
| `bucket_name` | State bucket name. |
| `bucket_url` | `gs://` URL. |
| `backend_hint` | How to wire a `gcs` backend with per-stack prefixes. |
