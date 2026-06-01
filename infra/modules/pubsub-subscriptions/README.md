# Module: pubsub-subscriptions

Pub/Sub **push** subscriptions that deliver to the worker Cloud Run service, with **OIDC** auth and a **dead-letter** policy ([ADR 0008](../../adr/0008-adopt-pubsub-push-as-async-target.md), [pubsub-worker.md](../../docs/pubsub-worker.md)).

Kept **separate from the `pubsub` (topics) module** on purpose: subscriptions need the worker's URL, topics do not. Splitting them lets the topics stack run early and this stack run **after** the worker exists — no topics↔worker cycle. Source and dead-letter topic IDs come in as inputs from the topics stack's `topic_ids` output.

## What it creates

- `google_pubsub_subscription` (push) per entry, with `oidc_token` (audience = worker URL, SA = `pubsub-push`), a `retry_policy`, and an optional `dead_letter_policy`.
- `roles/iam.serviceAccountTokenCreator` for the **Pub/Sub service agent** on each push SA (so Pub/Sub can mint the OIDC token).
- For dead-lettering: `roles/pubsub.publisher` for the service agent on the DLQ topic and `roles/pubsub.subscriber` on the source subscription.

Auth is **platform-enforced**: Cloud Run validates the OIDC token (audience + the `pubsub-push` SA's `roles/run.invoker`) before the request reaches the worker, so the app needs no shared secret.

## Usage (from the `pubsub-worker-subscriptions` stack)

```hcl
inputs = {
  project_id = local.env.locals.project_id
  subscriptions = {
    "workspace-events-worker-push" = {
      topic_id                   = dependency.pubsub.outputs.topic_ids["workspace-events"]
      push_endpoint              = "${dependency.cloud_run_worker.outputs.uri}/internal/pubsub/gcp"
      oidc_service_account_email = dependency.iam.outputs.emails["pubsub-push"]
      oidc_audience              = dependency.cloud_run_worker.outputs.uri
      dead_letter_topic_id       = dependency.pubsub.outputs.topic_ids["dead-letter"]
    }
  }
}
```

## Inputs

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `project_id` | string | — | Owning project (also where the push SA lives). |
| `name_prefix` | string | `""` | Prefix for subscription names (kept empty). |
| `labels` | map(string) | `{}` | Common labels. |
| `subscriptions` | map(object) | `{}` | name => { `topic_id`, `push_endpoint`, `oidc_service_account_email`, `oidc_audience?`, `ack_deadline_seconds?`, `dead_letter_topic_id?`, `max_delivery_attempts?`, `minimum_backoff?`, `maximum_backoff?`, `labels?` }. |

## Outputs

| Name | Description |
| --- | --- |
| `subscription_ids` | key => full subscription ID. |
| `subscription_names` | key => subscription short name. |
