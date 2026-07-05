# Secrets

SOPS/age encrypted dotenv files live here.

Edit through Taskfile:

```bash
task infra:secrets:edit ENV=dev APP=api
task infra:secrets:edit ENV=dev APP=worker
task infra:secrets:edit ENV=dev APP=alloy
```

Do not commit decrypted `.env` files, age private keys, SSH private keys, or generated Kamal secrets.

Example files stay as `.env.enc.example` templates. Real secret files must contain SOPS `ENC[...]` values.

Monitoring VM secrets live under `infra/secrets/monitoring/`. Create them with
SOPS directly, for example:

```bash
cp infra/secrets/monitoring/grafana-lgtm.env.enc.example infra/secrets/monitoring/grafana-lgtm.env.enc
sops --encrypt --input-type dotenv --output-type dotenv --in-place infra/secrets/monitoring/grafana-lgtm.env.enc
```
