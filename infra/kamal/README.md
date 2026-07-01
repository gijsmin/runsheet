# Kamal

Kamal owns Docker rollout for:

- `apps/api`
- `apps/worker`
- `tools/docker-socket-proxy`
- `tools/dozzle`
- `tools/beszel`
- `tools/uptime-kuma`

Cloudflare Pages apps (`web`, `dashboard`, `external`) are not Kamal apps.

Deploy through Taskfile:

```bash
task infra:deploy APP=api ENV=dev VERSION=<git-sha>
task infra:deploy APP=worker ENV=dev VERSION=<git-sha>
task infra:deploy APP=api ENV=dev
task infra:deploy-tools ENV=dev
```

Production deploys must use immutable image tags. Do not deploy `latest`.
