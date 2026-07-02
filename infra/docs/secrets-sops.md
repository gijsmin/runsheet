# SOPS Secrets

SOPS/age encrypted dotenv files live under `infra/secrets/<env>`.

Use:

```bash
task infra:secrets:edit ENV=dev APP=api
task infra:secrets:edit ENV=dev APP=worker
```

Deploy and provision scripts decrypt only at runtime and clean up temporary files. `task infra:check` does not decrypt real secrets.

## Rules

- Do not commit decrypted `.env` files.
- Do not commit generated private keys.
- Do not print decrypted secrets in CI logs.
- Deploy/provision scripts decrypt to temporary files only and clean them on exit.
- `task infra:check` runs static secret hygiene and does not decrypt real secrets.
