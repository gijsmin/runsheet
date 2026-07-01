# Observability

Current operational observability is:

- API and worker health checks through deployment scripts.
- Host logs through journald/Docker.
- Dozzle for live container logs.
- Beszel for lightweight host/container monitoring.
- Uptime Kuma for uptime checks and status page.

Internal tools are deployed manually with:

```bash
task infra:deploy-tools ENV=dev
```
