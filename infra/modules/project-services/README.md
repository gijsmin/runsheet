# Module: project-services

Enables a list of Google service APIs on a project. Thin wrapper around `google_project_service` with safe defaults
(does not disable APIs on destroy, so tearing down one stack cannot break another that shares an API).

## Usage

```hcl
module "project_services" {
  source = "../modules/project-services"

  project_id = "runsheet-shared" # example placeholder
  services = [
    "artifactregistry.googleapis.com",
    "cloudkms.googleapis.com",
    "iam.googleapis.com",
  ]
}
```

## Inputs

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `project_id` | string | — | Project on which to enable APIs. |
| `services` | list(string) | — | Service API names to enable. |
| `disable_services_on_destroy` | bool | `false` | Disable the API on destroy. Keep `false`. |
| `disable_dependent_services` | bool | `false` | Cascade-disable dependents. Keep `false`. |

## Outputs

| Name | Description |
| --- | --- |
| `enabled_services` | Sorted list of enabled service APIs. |
