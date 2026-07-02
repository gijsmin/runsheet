# OpenTelemetry

[Found] OpenTelemetry setup already lives in `packages/observability`. App
entrypoints pass env-derived options through `initObservability`.

## Boundary

[Rec] Keep direct OpenTelemetry SDK setup inside `packages/observability`.
Feature files in `apps/api`, `apps/worker`, `apps/dashboard`, `apps/external`,
and `apps/web` should not import raw `@opentelemetry/*`.

## Package Responsibilities

`packages/observability` owns:

- OTel Node SDK setup.
- Exporter protocol and endpoint mapping.
- Trace/log correlation.
- Metrics helpers.
- Safe attribute helpers.
- Worker job span helpers.
- Logger context helpers.

## App Responsibilities

App code decides what business events matter. It should use package helpers for
manual metrics or spans, and avoid collector, exporter, SigNoz, and SDK details.

## Resource Attributes

[Rec] Use short service names:

- `service.namespace=runsheet`
- `service.name=api|worker|dashboard|external|web|postgres|valkey|collector|host`
- `deployment.environment=dev|prd`
- `host.name=dev|prd1|prd2|monitoring`
- `vm.role=app|standby|monitoring`

[Rec] Do not encode environment, project, or deployment target in
`service.name`.
