# Internal Tools Overview

Runsheet internal tools are in scope:

- Uptime Kuma: private dashboard plus public status page.
- Docker socket proxy: read-only Docker API on host loopback.
- Beszel: private monitoring hub plus host agent.
- Dozzle: private live log viewer, deployed last.

Hostnames:

- Production: `logs.runsheet.events`, `monitor.runsheet.events`, `uptime.runsheet.events`, `status.runsheet.events`
- Development: `logs-dev.runsheet.events`, `monitor-dev.runsheet.events`, `uptime-dev.runsheet.events`, `status-dev.runsheet.events`

Ownership:

- OpenTofu: Cloudflare DNS and Access under `infra/tofu/envs/<env>/cloudflare`.
- Ansible: tool directories and backup timer.
- Kamal: tool containers under `infra/kamal/tools`.
- SOPS/age: tool secrets under `infra/secrets/<env>`.
- Taskfile: operator interface.

Useful commands:

```bash
task infra:deploy-tools ENV=dev MODE=--check
task infra:deploy-tools ENV=dev
task infra:deploy-tool TOOL=dozzle ENV=dev
```
