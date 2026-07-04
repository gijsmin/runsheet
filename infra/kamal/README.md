# Kamal

Kamal owns Docker rollout for:

- `apps/api`
- `apps/worker`
- `tools/docker-socket-proxy`

Cloudflare Pages apps (`web`, `dashboard`, `external`) are not Kamal apps.

Deploy through Taskfile:

```bash
task infra:deploy APP=api ENV=dev VERSION=<git-sha>
task infra:deploy APP=worker ENV=dev VERSION=<git-sha>
task infra:deploy APP=api ENV=dev
task infra:deploy-tool TOOL=docker-socket-proxy ENV=dev
```

The app-VM OpenTelemetry collector is **not** a Kamal tool: it needs host
networking, which a Kamal 2 service can't do (`--network kamal` is hardcoded). It
runs as an Ansible role (`infra/ansible/roles/otel-collector`), applied by
`provision-server`. App containers still point at `http://host.docker.internal:4318`.

Dozzle, Beszel, and Uptime Kuma were planned/configured but never deployed.
They were removed before the SigNoz rollout.

Production deploys must use immutable image tags. Do not deploy `latest`.
