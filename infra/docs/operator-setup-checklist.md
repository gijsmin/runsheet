# Operator setup checklist

The single "have I configured everything so deploys run?" checklist. It is **verification-oriented** and **cross-links**
rather than duplicates. Provisioning the VM itself (Ansible) is in [`infra/README.md`](../README.md); this covers the
GitHub + Cloudflare + secrets side. Everything here is an **operator action** — none of it is run by CI.

## 1. GitHub secrets & variables

`Settings → Secrets and variables → Actions`. `GITHUB_TOKEN` is provided automatically (GHCR auth) — do **not** set it.

| Item | GitHub target | Scope | Required for | Verify |
| --- | --- | --- | --- | --- |
| age **private** key | `SOPS_AGE_KEY` | repo **secret** | every VM deploy / migrate (decrypt secrets) | `gh secret list` |
| deploy SSH key (`deploy@<vm>`) | `SSH_PRIVATE_KEY` | repo **secret** | every VM deploy / migrate (SSH) | `gh secret list` |
| Cloudflare API token | `CLOUDFLARE_API_TOKEN` | repo **secret** | `deploy-web` / `deploy-dashboard` / `deploy-external` + `cloudflare-*` stacks | `gh secret list` |
| Cloudflare account id | `CLOUDFLARE_ACCOUNT_ID` | repo **secret** | Pages deploys | `gh secret list` |
| Sentry org / project / token *(opt)* | `SENTRY_ORG` / `SENTRY_PROJECT` / `SENTRY_AUTH_TOKEN` | repo var/secret | source-map upload | `gh variable list` / `gh secret list` |

## 2. GitHub Environments

Create two Environments under `Settings → Environments`. The approval split is load-bearing:

| Environment | Required reviewers | Branch restriction |
| --- | --- | --- |
| `dev` | **None** | none needed |
| `prd` | **Yes** (≥1) | **`main` only** (if supported) |

The `prd` approval is the deploy gate for `deploy-prd-*` and `migrate-prd`. **`dev` must NOT require reviewers** (dev
deploys are automatic on push to `main`).

## 3. VM (provisioned with Ansible — see infra/README.md)

- [ ] `infra/bin/bootstrap-server <env>` then `infra/bin/provision-server <env>` have run.
- [ ] An **Elastic IP** is attached and `api.<env>.runsheet.events` is a **DNS-only A record** to it.
- [ ] Security group inbound: `22` from your IP only; `80`/`443` from the world; **never** expose `3000`/`3001`/`5432`/`6379`.

## 4. Secrets (SOPS + age)

- [ ] `infra/secrets/<env>/*.env.enc` are filled and encrypted to the operator age key in `infra/secrets/.sops.yaml`
      ([secrets-sops.md](secrets-sops.md)).

## 5. Cloudflare OpenTofu state

- [ ] An R2 S3 API token is exported as `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`, plus `CLOUDFLARE_API_TOKEN`,
      before running Terragrunt ([terraform-terragrunt.md](terraform-terragrunt.md)).

## 6. Verify (read-only)

```sh
gh secret list                                                          # SOPS_AGE_KEY, SSH_PRIVATE_KEY, CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID
gh api repos/{owner}/{repo}/environments | jq '.environments[].name'    # dev + prd
gh api repos/{owner}/{repo}/environments/prd | jq '.protection_rules'   # has required_reviewers
gh api repos/{owner}/{repo}/environments/dev | jq '.protection_rules'   # EMPTY (no reviewers)
infra/bin/verify <env>                                                  # API/worker/Postgres/Valkey/disk/backups/firewall
```

## 7. Pre-first-deploy checklist

- [ ] `SOPS_AGE_KEY` + `SSH_PRIVATE_KEY` set.
- [ ] `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` set.
- [ ] `dev` Environment has **no** reviewers; `prd` Environment has **required reviewers** (+ `main`-only if supported).
- [ ] VM provisioned (Ansible); Elastic IP + DNS-only `api.<env>` record in place.
- [ ] `infra/secrets/<env>/*.env.enc` filled and encrypted.
- [ ] `infra/bin/verify <env>` is green.
