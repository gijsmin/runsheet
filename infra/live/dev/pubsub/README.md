# dev/pubsub

Topics created by this stack (no subscriptions yet — the worker doesn't exist).

- Topics (prefixed via `name_prefix = "runsheet-"`): `runsheet-email`, `runsheet-contact-form`,
  `runsheet-analytics`, `runsheet-workspace-events`.
- No env in the names: dev/prd are separate GCP projects, so the project already scopes the
  topics — `runsheet-email` in `ado-dev` and `runsheet-email` in `ado-prd` never collide.
