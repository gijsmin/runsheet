# Module: artifact-registry

Creates one Artifact Registry repository (Docker format by default) in the shared project and grants **repo-scoped**
writer/reader roles. Image paths follow `<location>-docker.pkg.dev/<project>/<repository_id>/<service>`.

Deploys use **digests, never `latest`** (see [releases-and-versioning.md](../../docs/releases-and-versioning.md)); keep
`immutable_tags = false` unless you intentionally deploy by version tag.

## Usage

```hcl
module "artifact_registry" {
  source = "../modules/artifact-registry"

  project_id     = "runsheet-shared" # example placeholder
  location       = "europe-west4"
  repository_id  = "runsheet"
  writer_members = ["serviceAccount:github-deploy@runsheet-shared.iam.gserviceaccount.com"] # example
  # reader_members = [...] # dev/prd Cloud Run service agents, granted later from env stacks
}
```

## Inputs

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `project_id` | string | — | Owning (shared) project. |
| `location` | string | `europe-west4` | Repository region. |
| `repository_id` | string | `runsheet` | Repository ID. |
| `description` | string | `Runsheet container images.` | Description. |
| `format` | string | `DOCKER` | Repository format. |
| `immutable_tags` | bool | `false` | Reject re-pushing a tag. Keep false (deploy by digest). |
| `writer_members` | list(string) | `[]` | Repo-scoped `artifactregistry.writer`. |
| `reader_members` | list(string) | `[]` | Repo-scoped `artifactregistry.reader`. |

## Outputs

| Name | Description |
| --- | --- |
| `repository_id` | Repository ID. |
| `repository_name` | Full resource name. |
| `registry_host` | `<location>-docker.pkg.dev`. |
| `image_path_prefix` | `<host>/<project>/<repo>` — append `/<service>@sha256:<digest>`. |
