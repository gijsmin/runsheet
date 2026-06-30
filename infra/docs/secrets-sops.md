# Secrets — SOPS + age

Encrypted secrets live in Git as **SOPS + age** dotenv files. There is **no cloud KMS and no runtime secret-manager
service** — deploys decrypt at deploy time and hand the values to Kamal as container env
([ADR 0016](../adr/0016-sops-age-ghcr-kamal-by-sha.md)).

## 1. The model (Decided)

```mermaid
flowchart LR
  dev[Operator] -->|age key, edit| sops[*.env.enc in Git]
  sops -->|infra/bin decrypt| deploy[deploy / migrate script]
  ci[CI: SOPS_AGE_KEY secret] --> deploy
  deploy -->|temporary Kamal secrets file| kamal[Kamal]
  kamal -->|container env| svc[api / worker]
```

- **Files:** `infra/secrets/<env>/*.env.enc` — SOPS-encrypted **dotenv** files, one per component (`api`, `worker`,
  `postgres`, `valkey`, `pgbackrest`). SOPS encrypts the values and leaves the keys readable, so a diff shows **which**
  key changed without revealing it.
- **Engine:** **age** — no cloud KMS. Rules live in `infra/secrets/.sops.yaml` (an age recipient public key).
- **CI / deploy:** CI holds the age **private** key as the `SOPS_AGE_KEY` secret; the deploy / migrate scripts decrypt
  into a **temporary** Kamal secrets file and delete it afterwards.
- **Runtime:** the container receives the values as env vars via Kamal — there is no secret service to read at runtime.

## 2. Operator workflow (Decided)

The `infra/bin` wrappers never write plaintext to disk. `<env>` = `dev` | `prd`; `<name>` = `api` | `worker` |
`postgres` | `valkey` | `pgbackrest`:

```sh
infra/bin/encrypt-secret <env> <name>   # decrypt -> $EDITOR -> re-encrypt infra/secrets/<env>/<name>.env.enc
infra/bin/decrypt-secret <env> <name>   # print one file's plaintext to stdout
```

New files start from the committed `*.env.enc.example` plaintext templates (they list the keys and are intentionally
**not** encrypted).

## 3. Applying a secret change (Decided)

| Environment | How it takes effect | Approval |
| --- | --- | --- |
| `dev` | the next dev deploy decrypts the current files (a change to `infra/secrets/dev/<app>.env.enc` also triggers that app's dev deploy) | none |
| `prd` | a manual prd deploy (`workflow_dispatch`, by Git SHA) decrypts the prd files | **required** (`prd` Environment) |

There is **no** separate secret-sync job — secrets are decrypted as part of each Kamal deploy / migrate
([ci-cd.md](ci-cd.md)). Changing a secret means **re-deploying** the affected service so its container picks up the new
env.

## 4. Runtime secrets (names only, never values)

App secrets: `DATABASE_URL` · `TOKEN_SECRET` · `EMAIL_CHANGE_CANCEL_TOKEN_SECRET` · `GOOGLE_CLIENT_SECRET` ·
`STRIPE_SECRET_KEY` · `STRIPE_WEBHOOK_SECRET` · `MAIL_RECIPIENT_HASH_SECRET` · `MAIL_INTERNAL_HMAC_SECRET` ·
`MAIL_OUTBOX_BODY_ENCRYPTION_KEY` · `RESEND_API_KEY` · `S3_ACCESS_KEY_ID` · `S3_SECRET_ACCESS_KEY` · `VALKEY_URL`. The
`postgres` / `valkey` / `pgbackrest` files carry the component credentials (DB superuser, `requirepass`, backup repo).

Object storage uses Cloudflare R2 via the S3-compatible SDK, so credentials use `S3_*` names; non-secret object config
(`S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`) stays as plain env.

## 5. Don't leak (Decided)

- `git diff` shows only ciphertext (`ENC[...]`) and a `sops:` metadata block — never a plaintext value.
- Decrypted / `*.dec.*` files and key material are git-ignored. If a decrypted file is ever committed, treat the secret
  as **exposed** — rotate it (new value → re-encrypt → redeploy) and scrub history if it was pushed.
- Never pass secret values on the command line or `echo` them; use the wrappers (stdin / `$EDITOR` only).

## 6. Non-secret config (keep separate)

VM size, Kamal / proxy config, Cloudflare account/zone/domain, Pages project names, feature flags, and timeouts are
**not** secrets — they are version-controlled in `infra/hosts`, the Ansible roles, the Kamal deploy configs, and
`infra/live/<env>/env.hcl` (see [environments.md](environments.md) §3). Keeping payloads out of these is what keeps them
reviewable.

> The age private key is the critical operator secret (held in CI as `SOPS_AGE_KEY`, and by operators locally). The
> legacy SOPS → GCP-KMS → Secret-Manager model ([ADR 0004](../adr/0004-use-sops-secret-manager.md)) was superseded by
> [ADR 0016](../adr/0016-sops-age-ghcr-kamal-by-sha.md).
