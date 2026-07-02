# Secrets

Secrets are SOPS/age-encrypted dotenv files under `infra/secrets/<env>`.

Examples:

- `infra/secrets/dev/api.env.enc`
- `infra/secrets/dev/worker.env.enc`
- `infra/secrets/dev/otel-collector.env.enc`
- `infra/secrets/monitoring/signoz.env.enc`
- `infra/secrets/prd/api.env.enc`

Edit through Taskfile:

```bash
task infra:secrets:edit ENV=dev APP=api
```

Rules:

- Do not commit decrypted `.env` files.
- Do not commit generated private keys.
- Do not print decrypted secrets in CI logs.
- Deploy/provision scripts decrypt to temporary files only and clean them on exit.
- `task infra:check` runs static secret hygiene and does not decrypt real secrets.
