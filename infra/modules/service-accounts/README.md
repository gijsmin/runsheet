# Module: service-accounts

Creates one service account per runtime service (identities only). **No role bindings** are created here — grant
resource-scoped roles from the stacks that own the target resources (e.g. secret access in the `secrets` stack; Cloud SQL
client / Pub/Sub publisher / `run.invoker` in their future stacks). This keeps each grant next to its resource and avoids
project-wide roles. See [iam.md](../../docs/iam.md).

## Usage

```hcl
module "runtime_sas" {
  source = "../modules/service-accounts"

  project_id = "runsheet-dev" # example placeholder
  service_accounts = {
    "api-runtime"    = { display_name = "Runsheet api runtime (dev)" }
    "web-runtime"    = { display_name = "Runsheet web runtime (dev)" }
    "worker-runtime" = { display_name = "Runsheet worker runtime (dev)" }
    "pubsub-push"    = { display_name = "Runsheet Pub/Sub push (dev)" }
  }
}
```

## Inputs

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `project_id` | string | — | Owning project. |
| `service_accounts` | map(object) | — | `account_id => { display_name, description? }`. |

## Outputs

| Name | Description |
| --- | --- |
| `emails` | `account_id => email`. |
| `members` | `account_id => serviceAccount:<email>` (for scoped role grants). |
| `ids` | `account_id => full resource name`. |
