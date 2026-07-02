# Kamal

Kamal owns Docker rollout for:

- `apps/api`
- `apps/worker`
- `tools/docker-socket-proxy`
- `tools/otel-collector`

Cloudflare Pages apps (`web`, `dashboard`, `external`) are not Kamal apps.

Deploy through Taskfile:

```bash
task infra:deploy APP=api ENV=dev VERSION=<git-sha>
task infra:deploy APP=worker ENV=dev VERSION=<git-sha>
task infra:deploy APP=api ENV=dev
task infra:deploy-tool TOOL=docker-socket-proxy ENV=dev
task infra:deploy-tool TOOL=otel-collector ENV=dev
```

`otel-collector` runs in host networking and exposes OTLP/HTTP only on
`127.0.0.1:4318` and `172.17.0.1:4318`. PR6 should point app containers at
`http://host.docker.internal:4318`.

Dozzle, Beszel, and Uptime Kuma were planned/configured but never deployed.
They were removed before the SigNoz rollout.

Production deploys must use immutable image tags. Do not deploy `latest`.
