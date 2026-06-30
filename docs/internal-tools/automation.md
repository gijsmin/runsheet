# Internal tooling stack — automation & what stays manual

This page is the honest map of what is reproducible/automated vs what an operator still does by
hand. Nothing below claims to be automated if it actually needs a manual dashboard step.

## 1. Fully automated (declarative / committed)

| Area | Tooling | Where |
|------|---------|-------|
| Cloudflare **DNS** records (proxied A → VM, gated on `vm_ip`) | OpenTofu + Terragrunt | `infra/modules/cloudflare-dns`, `infra/live/<env>/cloudflare-dns` |
| Cloudflare **Access** apps + allow policy (email/domain, per-app session) | OpenTofu + Terragrunt | `infra/modules/cloudflare-access`, `infra/live/<env>/cloudflare-access` |
| **Kamal** config + deploy (routing via kamal-proxy, limits, restart, healthchecks, volumes) | Kamal | `infra/kamal/tools/*` |
| **Wrapper images** (thin `FROM upstream:<pin>` + `service` label → GHCR) | Kamal builder | `infra/kamal/tools/*/Dockerfile` |
| Host **data dirs** + daily SQLite **backup timer** | Ansible | `infra/ansible/roles/tools`, `playbooks/tools.yml` |
| **Static validation** (hostname/TLS guards, kamal config dev+prd, tofu fmt+validate, ansible syntax, shellcheck, secret-hygiene) | GitHub Actions | `.github/workflows/tools-config-check.yml` |

No Advanced Certificate Manager / Total TLS anywhere — all tool hostnames are single-level, so
free Universal SSL covers the edge cert (a CI guard fails the build if `total_tls` ever returns).

## 2. Operator-run but scripted (one command, safe, idempotent)

| Script | Does | Notes |
|--------|------|-------|
| `infra/bin/bootstrap-tools-secrets <env>` | checks required env vars (presence only), generates the Dozzle users file, encrypts the Origin CA cert/key into SOPS (when you point it at the PEM files), reports what's still manual, fails on placeholders | never prints secrets; never commits |
| `infra/bin/bootstrap-dozzle-users` | writes the bcrypt `users.yml` (fallback auth) from `$DOZZLE_ADMIN_PASSWORD` / hidden prompt / generated | gitignored; baked into the wrapper image |
| `infra/bin/bootstrap-beszel-agent <env>` | validates the agent `KEY`/`TOKEN` SOPS secret is present + non-placeholder, then boots the agent accessory | phase 2 of Beszel (after hub first-run) |
| `infra/bin/deploy-tool <tool> <env> [--config-only]` | builds the wrapper → GHCR → `kamal deploy` (or just renders config) | reused by the rollout |
| `infra/bin/rollout-tools-dev [--check]` | full dev rollout in the required order with Access/TLS/loopback/backup verification; `--check` verifies prerequisites only | stops on error; never hides a failed check |
| `infra/bin/rollout-tools-prd [--check]` | same, **guarded** — refuses while prd `vm_ip` is unset | production stays inert until provisioned |
| `infra/bin/tools-backup-now <env>` | runs the backup timer now + prints the result | verification in the rollout |

### Dry run

```bash
infra/bin/rollout-tools-dev --check
```

Verifies: required local tools, required env vars (`SOPS_AGE_KEY`, `KAMAL_REGISTRY_PASSWORD`,
`CLOUDFLARE_API_TOKEN`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`), the `tools-shared.env.enc`
secret, the Dozzle `users.yml`, and a set `vm_ip` — **without deploying**. It exits non-zero (with
the exact missing item) until all prerequisites are satisfied.

## 3. Still manual (and why) — the only dashboard/first-run steps

These cannot be safely or stably automated with the current provider/tool APIs. Each is a
one-time action.

1. **Cloudflare Zero Trust team creation.** The `cloudflare_zero_trust_organization` resource only
   *manages settings of an existing* team and is **account-wide** (it would affect every Access app
   on the account). There is no resource that *creates* the team. → Create the Zero Trust
   organization once in the dashboard; we deliberately do **not** Terraform-manage the org-wide
   settings (blast radius). Per-app session + the allow policy ARE managed (in `cloudflare-access`).

2. **Cloudflare Origin CA certificate (`*.runsheet.events`).** Issuing it needs the special Origin
   CA key (separate from the API token), and Terraform-managing it would write the certificate (and,
   if generated in-state, the private key) into the Terragrunt state on R2 — violating the
   "secrets live in SOPS, never in state" convention. → Create the free Origin CA cert once
   (dashboard: SSL/TLS → Origin Server → Create Certificate, hostnames `*.runsheet.events`), then let
   `bootstrap-tools-secrets` encrypt the cert + key into SOPS (`TOOLS_ORIGIN_CERT_FILE` /
   `TOOLS_ORIGIN_KEY_FILE`). The fiddly part (the `\n`-escaping + encryption) is scripted; the
   issuance is the manual step. See [domains.md](domains.md).

3. **Beszel first admin + agent pairing.** The admin user *can* be created non-interactively
   (PocketBase `superuser upsert`), but the per-system agent `KEY`/`TOKEN` are issued by the hub when
   you "Add System" — there is no stable env/API to pre-seed them. → Two-phase: deploy the hub,
   create the admin + "Add System" in the UI, store `KEY`/`TOKEN` with
   `infra/bin/encrypt-secret <env> tools-beszel`, then `infra/bin/bootstrap-beszel-agent <env>`
   (the rollout stops and tells you exactly this if the secret is absent).

4. **Uptime Kuma first admin + monitors + status page.** Uptime Kuma has **no stable provisioning
   API**: the Socket.io interface is explicitly unsupported for third parties and changes between
   versions, and v2 removed JSON config import. → First-run admin, monitors, and the public status
   page are set up once in the UI. The monitor list + status-page steps are in
   [deployment.md](deployment.md).

## Summary by tool of management

- **Terraform/OpenTofu-managed:** Cloudflare DNS records; Cloudflare Access apps + allow policy.
- **Ansible-managed:** host data dirs (`/srv/runsheet/tools/*`); the daily backup systemd timer + script.
- **Kamal-managed:** all four containers (wrapper build, deploy, kamal-proxy routing, limits, restart, healthchecks, volumes) + the Beszel agent accessory.
- **Shell-script automated:** secret bootstrap, Dozzle users, Beszel agent boot, the full guarded rollout + verification, backups.
- **Manual (above):** Zero Trust team, Origin CA cert issuance, Beszel pairing token, Uptime Kuma first-run.
