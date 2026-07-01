# SOPS Secrets

SOPS/age encrypted dotenv files live under `infra/secrets/<env>`.

Use:

```bash
task infra:secrets:edit ENV=dev APP=api
task infra:secrets:edit ENV=dev APP=worker
```

Deploy and provision scripts decrypt only at runtime and clean up temporary files. `task infra:check` does not decrypt real secrets.
