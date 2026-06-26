# Secrets — SOPS & Secret Manager

Encrypted secrets live in Git via **SOPS**; runtime services read decrypted values from **GCP Secret Manager**. CI
bridges the two. Terraform manages secret *containers and IAM*, never secret *payloads*
([ADR 0004](../adr/0004-use-sops-secret-manager.md)).

## 1. The model (Decided)

```mermaid
flowchart LR
  dev[Developer] -->|GCP KMS via ADC, edit| sops[SOPS-encrypted files in Git]
  sops -->|CI decrypts via KMS| ci[CI/CD]
  ci -->|create new version| sm[(Secret Manager)]
  sm -->|runtime read| run[Cloud Run api/worker]
  tf[Terraform] -->|creates container + IAM only| sm
```

- **Editing:** developers edit SOPS files locally with **GCP KMS** (no age keys) — SOPS uses Application Default
  Credentials, so an operator needs `roles/cloudkms.cryptoKeyEncrypterDecrypter` on the SOPS key (see §7).
- **CI decryption:** CI decrypts using the **same GCP KMS** key via OIDC → deploy SA (decrypt-only).
- **CI identity:** **GitHub OIDC / Workload Identity Federation** — **no long-lived JSON service-account keys**.
- **Runtime:** Cloud Run reads secret values from Secret Manager by reference.

**The model in one place (canonical):**

1. **SOPS/Git is the reviewed source of intended secret values.**
2. **Secret Manager is the runtime source of truth** consumed by Cloud Run.
3. **`sync-secrets.yml` writes Secret Manager versions and rolls Cloud Run without rebuilding.**
4. **Terraform owns** secret containers, IAM, Cloud Run secret references, and revision metadata.
5. **Terraform never owns** secret payloads or secret versions.
6. **Direct Secret Manager edits are break-glass/manual overrides only** and must be followed by a SOPS
   reconciliation PR (see §3.1).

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

Implemented as [`.github/workflows/sync-secrets.yml`](../../.github/workflows/sync-secrets.yml) +
[`infra/scripts/sync-secrets.sh`](../scripts/sync-secrets.sh): it decrypts via KMS (OIDC, no keys), writes a Secret
Manager version per changed key (best-effort value dedup — full dedup needs `secretmanager.secretAccessor` on each
secret), then rolls the affected Cloud Run revisions via [`infra/scripts/roll-cloud-run.sh`](../scripts/roll-cloud-run.sh)
so `latest` is picked up without a rebuild. prd is gated by the `prd` GitHub Environment approval.

## 3.1 Break-glass / manual override (not the normal path)

The reviewed path above is the default for **every** secret change. In an incident you may need a value
live **before** a SOPS PR can merge. Then, and only then:

1. Edit the value directly in **Secret Manager** (add a new version) —
   `gcloud secrets versions add <NAME> --data-file=-` (stdin; never echo the value or pass it as an argument).
2. Make the service pick it up with **no rebuild**: run
   [`roll-service.yml`](../../.github/workflows/roll-service.yml) with `service=<api|worker>`,
   `reason=secret` — it rolls the **current digest** and bumps `runsheet.events/secrets-revision` +
   `deploy-kind=secret`. It writes **no** Secret Manager value itself.
3. **Reconcile:** open a follow-up SOPS PR so `infra/secrets/<env>/*.enc.yaml` matches the live value, so
   Git stays the reviewed source of truth.

`roll-service.yml` is **not** an alternative secret-deploy mechanism — it carries no secret value, it only
triggers a revision roll. Normal secret changes still go through a SOPS PR + `sync-secrets.yml`.

## 4. Secret Manager version behavior (Decided)

- On change, **add a new version**; reference services at `latest` or pin a version.
- **Do not destroy old versions immediately** — keep them for rollback.
- **Optionally disable** old versions after a successful deploy.
- **Never print secret values in CI logs** (mask, and write via stdin/files, not args).
- Cloud Run picks up a changed secret only on a **new revision**. `sync-secrets` rolls it automatically by bumping a
  template annotation (`runsheet.events/secrets-revision`) on the affected services — same image digest, no rebuild
  (see the secret-only release type in [releases-and-versioning.md](releases-and-versioning.md)).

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

## 7. Local developer flow (Decided — KMS only)

Source of truth: `infra/secrets/<env>/*.enc.yaml`, encrypted by the shared SOPS KMS key (rules in
`infra/secrets/.sops.yaml`). **No age keys.** The `*.enc.yaml.example` files are plaintext templates listing the keys.

**One-time setup**

1. Be granted `roles/cloudkms.cryptoKeyEncrypterDecrypter` on the SOPS key — add your principal to
   `sops_kms_encrypter_decrypter_members` in `infra/bootstrap` and apply. (Read-only/CI identities get
   `cryptoKeyDecrypter` instead and cannot edit.)
2. `gcloud auth application-default login` — SOPS reads these ADC credentials for KMS.
3. Put the real key id in `.sops.yaml`: `tofu -chdir=infra/bootstrap output -raw sops_kms_key_id`.

**Edit a secret** (never writes plaintext to disk):

```sh
infra/scripts/edit-secret.sh infra/secrets/dev/api.enc.yaml   # opens $EDITOR; re-encrypts on save
```

**Create a new secret file** from its template:

```sh
cp infra/secrets/dev/api.enc.yaml.example infra/secrets/dev/api.enc.yaml
$EDITOR infra/secrets/dev/api.enc.yaml                        # fill the REPLACE_ME values
infra/scripts/encrypt-secret.sh infra/secrets/dev/api.enc.yaml
```

**Read one value** (to stdout only): `infra/scripts/decrypt-secret.sh infra/secrets/dev/api.enc.yaml`.

**Verify nothing leaked before committing**

- `git diff` shows only ciphertext (`ENC[...]`) and a `sops:` metadata block — never a plaintext value.
- `grep -L "sops:" infra/secrets/<env>/*.enc.yaml` lists any file missing SOPS metadata (still plaintext) — it must
  print nothing.

**Recover from an accidental decrypted file**

- Decrypted / `*.dec.*` / `*.decrypted.*` files and key material are git-ignored, so they normally can't be committed.
- If you wrote one: delete it. If it was ever `git add`-ed or committed, treat the secret as **exposed** — rotate it
  (new value → re-encrypt → sync → redeploy) and scrub history if it was pushed.
- Never pass secret values on the command line or `echo` them; use the scripts (stdin / `$EDITOR` only).
