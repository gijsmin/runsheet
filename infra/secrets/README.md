# Secrets (SOPS + age source of truth)

Encrypted secret **values** live here in Git as **SOPS + age** dotenv files. The VM deploy / migrate scripts decrypt
them at deploy time and hand them to Kamal as container env — there is **no cloud KMS and no runtime secret-manager
service** ([ADR 0016](../adr/0016-sops-age-ghcr-kamal-by-sha.md)). See [../docs/secrets-sops.md](../docs/secrets-sops.md).

## Layout

```
secrets/
  .sops.yaml                 # age recipient rule for *.env.enc
  dev/  prd/
    api.env.enc              # api container env
    worker.env.enc           # worker container env
    postgres.env.enc         # Postgres superuser / app DB credentials
    valkey.env.enc           # Valkey requirepass / URL
    pgbackrest.env.enc       # pgBackRest repo credentials
    *.env.enc.example        # plaintext templates (committed): copy -> fill -> encrypt
```

Each file is a **dotenv** of the component's production env vars. SOPS encrypts the values and leaves the keys readable,
so a diff shows **which** key changed without revealing it.

## Operator flow

```sh
# <env> = dev|prd ; <name> = api|worker|postgres|valkey|pgbackrest
infra/bin/encrypt-secret <env> <name>   # decrypt -> $EDITOR -> re-encrypt infra/secrets/<env>/<name>.env.enc
infra/bin/decrypt-secret <env> <name>   # print one file's plaintext to stdout
```

CI decrypts with the `SOPS_AGE_KEY` secret. New files start from the committed `*.env.enc.example` templates.

## Rules

- Only `*.env.enc` (ciphertext) and `*.env.enc.example` (placeholders) are committed.
- **Never** commit a decrypted file or any age private key — `.gitignore` enforces this.
- `git diff` shows only `ENC[...]` and a `sops:` metadata block. If a plaintext value ever lands in a tracked file,
  treat the secret as **exposed** and rotate it.
