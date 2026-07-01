# Secrets

SOPS/age encrypted dotenv files live here.

Edit through Taskfile:

```bash
task infra:secrets:edit ENV=dev APP=api
task infra:secrets:edit ENV=dev APP=worker
task infra:secrets:edit ENV=dev APP=tools-shared
task infra:secrets:edit ENV=dev APP=tools-beszel
```

Do not commit decrypted `.env` files, age private keys, SSH private keys, or generated Kamal secrets.

Example files stay as `.env.enc.example` templates. Real secret files must contain SOPS `ENC[...]` values.
