# Module: pubsub

Creates a set of Pub/Sub **topics** (only). Topic names are prefixed via `name_prefix` (e.g. `runsheet-`); dev and prd are
separate GCP projects, so the prefix carries no env. Follows the Pub/Sub direction in [pubsub-worker.md](../../docs/pubsub-worker.md) and
[ADR 0008](../../adr/0008-adopt-pubsub-push-as-async-target.md).

**Explicitly not here** (deferred to later phases):

- `google_pubsub_subscription` — push subscriptions need the `worker` Cloud Run service (doesn't exist yet).
- Dead-letter topics + retry policy.
- IAM — the `api-runtime` topic-scoped `roles/pubsub.publisher` grant and the `pubsub-push` `roles/run.invoker` grant are
  granted in the Cloud Run / Pub/Sub-integration phase, scoped to the specific topic/service ([iam.md](../../docs/iam.md)).

> These topics back `@runsheet/pubsub` (the provider-agnostic messaging package). The publisher and GCP push consumer
> are implemented in code; wiring subscriptions/IAM into the deployment is the remaining integration step.

## Usage

```hcl
module "pubsub" {
  source = "../modules/pubsub"

  project_id  = "runsheet-dev" # example placeholder
  name_prefix = "runsheet-"
  labels      = { managed_by = "terraform", env = "dev" }
  topics = {
    "email"            = {}
    "contact-form"     = {}
    "analytics"        = {}
    "workspace-events" = {}
  }
}
```

## Inputs

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `project_id` | string | — | Owning project. |
| `name_prefix` | string | `""` | Prepended to each topic key → GCP topic name. |
| `labels` | map(string) | `{}` | Common labels for all topics. |
| `topics` | map(object) | — | `logical_key => { labels? }`. Topics only. |

## Outputs

| Name | Description |
| --- | --- |
| `topic_names` | `logical_key => topic short name`. |
| `topic_ids` | `logical_key => projects/<project>/topics/<name>`. |
