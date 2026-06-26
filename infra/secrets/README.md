# Secrets (SOPS source of truth)

Encrypted secret **values** live here in Git; runtime services read them from GCP Secret Manager.
Terraform owns the secret *containers + IAM* (`live/<env>/secrets`), **never** the payloads. SOPS bridges the two:
the `sync-secrets` workflow (CI) decrypts these files and writes Secret Manager versions. See
[../docs/secrets-sops.md](../docs/secrets-sops.md) and [ADR 0004](../adr/0004-use-sops-secret-manager.md).

## Layout

```
secrets/
  .sops.yaml            # KMS rules (replace the gcp_kms placeholder with the bootstrap output)
  dev/  prd/
    shared.enc.yaml     # read by api AND worker: DATABASE_URL, STRIPE_SECRET_KEY, MAIL_OUTBOX_BODY_ENCRYPTION_KEY
    api.enc.yaml        # read by api only
    worker.enc.yaml     # read by worker only
    *.enc.yaml.example  # plaintext templates (committed); copy -> fill -> encrypt
```

Each YAML **key is a Secret Manager container id** (= the app's production env var). The grouping (shared / api /
worker) mirrors least-privilege read access in `live/<env>/secrets/terragrunt.hcl`; every secret lives in **exactly one**
file (no duplicates, so sync is unambiguous).

## Create the real encrypted files (operator, after bootstrap)

```sh
# run from the repo root
gcloud auth application-default login                          # operator creds with KMS encrypt/decrypt
cp infra/secrets/dev/api.enc.yaml.example infra/secrets/dev/api.enc.yaml
$EDITOR infra/secrets/dev/api.enc.yaml                         # replace the REPLACE_ME values
infra/scripts/encrypt-secret.sh infra/secrets/dev/api.enc.yaml
git add infra/secrets/dev/api.enc.yaml                         # now ciphertext
```

Edit later with `infra/scripts/edit-secret.sh <file>` (decrypts in memory only). Read a value with
`infra/scripts/decrypt-secret.sh <file>` (prints to stdout; never writes a decrypted file).

## Rules

- Only `*.enc.yaml` (ciphertext) and `*.enc.yaml.example` (placeholders) are committed.
- **Never** commit a decrypted file or any KMS/age private key — `.gitignore` enforces this.
- New secret: add its container id in `live/<env>/secrets/terragrunt.hcl` **first**, then add the key here.
