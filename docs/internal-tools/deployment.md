# Internal Tools Deployment

Preflight:

```bash
task infra:deploy-tools ENV=dev MODE=--check
```

Full rollout:

```bash
task infra:deploy-tools ENV=dev
```

The rollout order is intentional:

1. Ansible host prep for tool data and backups.
2. Cloudflare DNS.
3. Cloudflare Access.
4. Uptime Kuma.
5. Docker socket proxy.
6. Beszel hub and agent when pairing secrets exist.
7. Dozzle last.
8. Backup verification.

Beszel first-run remains manual: deploy the hub, create the admin user, add a system, then store `KEY` and `TOKEN` with:

```bash
task infra:secrets:edit ENV=dev APP=tools-beszel
infra/scripts/bootstrap-beszel-agent dev
```

Deploy one tool:

```bash
task infra:deploy-tool TOOL=uptime-kuma ENV=dev
task infra:deploy-tool TOOL=docker-socket-proxy ENV=dev
task infra:deploy-tool TOOL=beszel ENV=dev
task infra:deploy-tool TOOL=dozzle ENV=dev
```

Take a tool backup before major version bumps:

```bash
infra/scripts/tools-backup-now dev
```
