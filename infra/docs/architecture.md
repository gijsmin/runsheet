# Infrastructure Architecture

Runsheet uses a small VM-based deployment model:

- `api`: Docker container on the AWS VM, routed by `kamal-proxy`.
- `worker`: Docker container on the AWS VM, no public route.
- `web`, `dashboard`, `external`: Cloudflare Pages direct-upload projects, deployed by Wrangler CI.
- Postgres and Valkey: host-level services configured by Ansible.
- Infra tools: `docker-socket-proxy` stays as a read-only Docker API proxy for
  the local OTel Collector; `otel-collector` ships host/container/service
  telemetry to `otel.runsheet.events`.

OpenTofu owns cloud resources:

- Cloudflare DNS and Access.
- Cloudflare R2 buckets.
- Cloudflare Pages projects/custom domains where import is safe.
- AWS VM/security group/EIP definitions after explicit import.

Ansible owns host setup only: Docker, deploy user, firewall/security, Postgres, Valkey, backup timers, log rotation, unattended upgrades, and directories.

Kamal owns Docker deployment only: `api`, `worker`, and infra tools. It is also the only reverse proxy layer through Kamal proxy.

SOPS/age owns runtime secrets. Decrypted files are generated only at deploy/provision time and removed afterwards.
