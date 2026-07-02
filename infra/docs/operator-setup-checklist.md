# Operator Setup Checklist

- Install `task`, `tofu`, `ansible-playbook`, `kamal`, `sops`, `age`, `docker`, `ssh`, and `curl`.
- Export `CLOUDFLARE_API_TOKEN`, R2 backend `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`, and deploy credentials as needed.
- Bootstrap host: `task infra:bootstrap ENV=dev`.
- Provision host: `task infra:provision ENV=dev`.
- Validate: `task infra:check`.
- Plan cloud changes: `task infra:plan ENV=dev STACK=dns`.
- Deploy apps: `task infra:deploy APP=api ENV=dev VERSION=<git-sha>`.
- Deploy infra tools when needed: `task infra:deploy-tool TOOL=docker-socket-proxy ENV=dev MODE=--config-only` and `task infra:deploy-tool TOOL=otel-collector ENV=dev MODE=--config-only`.
