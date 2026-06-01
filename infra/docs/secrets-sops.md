# Secrets — SOPS & Secret Manager

Encrypted secrets live in Git via **SOPS**; runtime services read decrypted values from **GCP Secret Manager**. CI
bridges the two. Terraform manages secret *containers and IAM*, never secret *payloads*
([ADR 0004](../adr/0004-use-sops-secret-manager.md)).

## 1. The model (Decided)

```mermaid
flowchart LR
  dev[Developer] -->|age key, edit| sops[SOPS-encrypted files in Git]
  sops -->|CI decrypts via KMS| ci[CI/CD]
  ci -->|create new version| sm[(Secret Manager)]
  sm -->|runtime read| run[Cloud Run api/worker]
  tf[Terraform] -->|creates container + IAM only| sm
```

- **Editing:** developers edit SOPS files locally using **age** keys.
- **CI decryption:** CI decrypts using **GCP KMS** (not a developer age key).
- **CI identity:** **GitHub OIDC / Workload Identity Federation** — **no long-lived JSON service-account keys**.
- **Runtime:** Cloud Run reads secret values from Secret Manager by reference.

## 2. Terraform vs. payloads (Decided — important)

- Terraform **creates** the Secret Manager secret *container* and the IAM bindings (who can read it).
- Terraform **never** sets the secret *value* — putting payloads in Terraform would leak them into Terraform state.
- A separate **secret-sync** step (CI) decrypts SOPS and writes the actual values as new Secret Manager versions. See
  [ci-cd.md](ci-cd.md).

## 3. Sync workflow split (Decided)

| Environment | Trigger | Approval |
| --- | --- | --- |
| `dev` | Auto on `main` when dev SOPS files change | None |
| `prd` | Manual / protected workflow | **Required** |

## 4. Secret Manager version behavior (Decided)

- On change, **add a new version**; reference services at `latest` or pin a version.
- **Do not destroy old versions immediately** — keep them for rollback.
- **Optionally disable** old versions after a successful deploy.
- **Never print secret values in CI logs** (mask, and write via stdin/files, not args).
- Cloud Run picks up a changed secret/env only on a **new revision/restart**. A secret-only change that must take effect
  may require a redeploy of the affected service — see the secret-only release type in
  [releases-and-versioning.md](releases-and-versioning.md).

## 5. Runtime secrets (names only, never values)

`DATABASE_URL` · `TOKEN_SECRET` · `EMAIL_CHANGE_CANCEL_TOKEN_SECRET` · `GOOGLE_CLIENT_SECRET` · `STRIPE_SECRET_KEY` ·
`STRIPE_WEBHOOK_SECRET` · `MAIL_RECIPIENT_HASH_SECRET` · `MAIL_INTERNAL_HMAC_SECRET` ·
`MAIL_OUTBOX_BODY_ENCRYPTION_KEY` · `RESEND_API_KEY` · `S3_ACCESS_KEY_ID` · `S3_SECRET_ACCESS_KEY`.

Object storage uses Cloudflare R2 through the S3-compatible SDK, so secret credentials intentionally use `S3_*` env var
names. Non-secret object-storage config (`S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_FORCE_PATH_STYLE`) stays in Cloud
Run plain env.

## 6. Non-secret config (Decided — keep separate)

Not secrets; belongs in Terraform/env and **should** be visible in `terraform plan`:

- Cloud Run CPU/memory/concurrency, min/max instances
- job timeout values
- safe feature flags
- static config values

Keeping secret values out of this set is what makes plans reviewable without leaking anything.
