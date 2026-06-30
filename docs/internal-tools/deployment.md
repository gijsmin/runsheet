# Internal tooling stack — deployment, upgrade & rollback

All three tools deploy with **Kamal** as ordinary apps. Because the upstream images are
third-party, each app is a **thin wrapper image**: `infra/kamal/tools/<tool>/Dockerfile` is
`FROM <upstream>:<pin>` plus the `LABEL service=…` that Kamal needs to manage the container.
The wrapper is built and pushed to **GHCR** (reusing the api/worker registry + token), then
deployed — so the pin lives in the `FROM` line and nothing floats.

## Scripted rollout (recommended)

The whole dev rollout is one guarded, idempotent, verify-as-it-goes script (see the
automation map in [automation.md](automation.md)):

```bash
export KAMAL_REGISTRY_PASSWORD=… CLOUDFLARE_API_TOKEN=… AWS_ACCESS_KEY_ID=… AWS_SECRET_ACCESS_KEY=… SOPS_AGE_KEY=…
infra/bin/bootstrap-tools-secrets dev      # secrets + Dozzle users.yml; reports anything still manual
infra/bin/rollout-tools-dev --check        # verify prerequisites WITHOUT deploying
infra/bin/rollout-tools-dev                # host prep -> DNS -> Access -> deploy (uptime->socket->beszel->dozzle) + verify
```

`rollout-tools-dev` stops at the Beszel pairing step the first time (prints the exact UI steps),
then you store `KEY`/`TOKEN` and re-run it to pair the agent and finish with Dozzle. Production
uses `infra/bin/rollout-tools-prd`, which **refuses to run while the prd `vm_ip` is unset**.

The sections below are the underlying mechanics those scripts invoke (and the manual first-run steps).

## Prerequisites

- **VM provisioned** with the `tools` Ansible role (data dirs + backup timer):
  ```bash
  ansible-playbook -i infra/ansible/inventory/dev.yml infra/ansible/playbooks/tools.yml
  # or the whole site: …/playbooks/site.yml
  ```
- **GHCR token** exported as `KAMAL_REGISTRY_PASSWORD` (write:packages to build/push,
  read:packages to pull) — same token used for the api/worker.
- **Secrets** created from the templates (see below).
- **Cloudflare** DNS + Access + TLS in place — see [domains.md](domains.md). (Tools also work
  before Cloudflare is finished if you point DNS grey-cloud temporarily; production wants the
  full orange-cloud + Access path.)
- **kamal + docker** available locally (or use the manual GHCR/CI path). Kamal is pinned in
  `infra/kamal/Gemfile` (2.12.0); the deploy scripts use the local `kamal`.

### Secrets

Use the bootstrap scripts (they never print secrets, never commit, and fail on placeholders):

```bash
# Origin CA cert/key into SOPS + Dozzle users.yml, and a report of anything still manual:
TOOLS_ORIGIN_CERT_FILE=origin-cert.pem TOOLS_ORIGIN_KEY_FILE=origin-key.pem \
  infra/bin/bootstrap-tools-secrets dev
# (Origin CA cert is created once in Cloudflare — see domains.md. Set DOZZLE_ADMIN_PASSWORD to
#  choose the Dozzle fallback password, else bootstrap-dozzle-users prompts/generates one.)

# Beszel agent pairing (KEY + TOKEN) — only AFTER the hub first-run (see below):
infra/bin/encrypt-secret dev tools-beszel      # fill KEY/TOKEN, then: infra/bin/bootstrap-beszel-agent dev
```

Under the hood these use `infra/bin/encrypt-secret` (SOPS+age). Dozzle and Uptime Kuma need **no**
SOPS tool-secret file (Dozzle's `users.yml` is baked into its wrapper image; Uptime Kuma's admin is
set on first run).

## Deploy

Deploy **order matters**: the socket proxy first (Dozzle and the Beszel agent depend on it).

```bash
export KAMAL_REGISTRY_PASSWORD=<ghcr-token>

infra/bin/deploy-tool docker-socket-proxy dev
infra/bin/deploy-tool dozzle              dev
infra/bin/deploy-tool beszel              dev    # boots the hub, then the agent accessory
infra/bin/deploy-tool uptime-kuma         dev
```

`deploy-tool` reads the pin from the wrapper `Dockerfile`, decrypts the SOPS secrets into a
transient `.kamal/secrets.<env>`, then runs `kamal deploy -d <env> --version <pin>` (which
builds the wrapper, pushes it to GHCR, and deploys it).

> **First-ever deploy of a new app on the host:** if kamal-proxy doesn't yet know the app, run
> `kamal setup -d dev` once from `infra/kamal/tools/<tool>` instead of `deploy-tool`. After
> that, `deploy-tool` is the normal path.

### Manual / CI path (no local Docker)

The deploy is intentionally **manual** (not auto-applied on push). To deploy from CI, mirror
`_deploy-vm.yml`: build+push `infra/kamal/tools/<tool>/Dockerfile` to
`ghcr.io/gijsmin/runsheet-<tool>:<pin>`, decrypt secrets into `.kamal/secrets.<env>`, then
`kamal deploy -d <env> --version <pin> --skip-push`.

## Recommended first-time rollout (validate incrementally)

Prove the Cloudflare DNS + Access + TLS path on the simplest tool before the rest. Uptime Kuma
needs no socket proxy, so it goes first; the socket proxy is deployed just before Beszel (the
Beszel agent and Dozzle both depend on it).

1. Deploy **Uptime Kuma** only: `infra/bin/deploy-tool uptime-kuma dev`.
2. Apply DNS + Access for `uptime-dev.runsheet.events` (`cloudflare-dns` + `cloudflare-access` stacks).
3. Verify the hostname is **Access-protected** and TLS works end-to-end through Cloudflare.
4. Verify `status-dev.runsheet.events` is **public** (no Access challenge), if you enabled a status page.
5. Deploy the socket proxy then **Beszel**: `infra/bin/deploy-tool docker-socket-proxy dev` → `infra/bin/deploy-tool beszel dev`.
6. Pair the Beszel agent with the hub (first-run KEY/TOKEN, below) and confirm host + container metrics.
7. Deploy **Dozzle** last: `infra/bin/deploy-tool dozzle dev`.
8. Verify Dozzle is **unreachable without Cloudflare Access** (and that its own login still gates a direct origin hit).
9. Run the backup timer once: `infra/bin/tools-backup-now dev`.
10. Confirm the [restore steps](backups.md) are sufficient (unpack an archive, open the `.db`).

## First-run manual steps

These cannot be scripted via the current tool APIs — do them once after the first deploy.

### Beszel
1. Open `https://monitor-dev.runsheet.events` (through Cloudflare Access).
2. Create the admin user (first-run wizard).
3. **Add System** → host `localhost`, port `45876`. Beszel shows a **public KEY** and a
   **TOKEN**. Put them in `infra/secrets/dev/tools-beszel.env.enc` (`KEY`, `TOKEN`) and
   re-run `infra/bin/deploy-tool beszel dev` so the agent boots and pairs. The agent dials the
   hub on `http://127.0.0.1:8090` (intra-host, bypassing Cloudflare Access).

### Uptime Kuma
1. Open `https://uptime-dev.runsheet.events`; create the admin user.
2. Add monitors:
   - `https://runsheet.events`
   - `https://app.runsheet.events`
   - `https://api.runsheet.events/health`
   - the worker health endpoint if you expose one externally (it is internal today)
   - the admin tool hosts (`logs-dev` / `monitor-dev` / `uptime-dev.runsheet.events`) — note these sit behind Cloudflare
     Access, so an external HTTP check returns the Access login (a 200/302), not the tool.
     Prefer monitoring them from the VM (a local/private monitor) or accept the Access page as
     the "is the edge up" signal.
3. **Status page:** Settings → Status Pages → create one, give it the slug you want, attach the
   public monitors, and publish. Set it as the **entry page** (Settings → General → Entry Page)
   so `status.<domain>/` shows the status page rather than the login. The admin dashboard
   still requires login regardless of which hostname is used.

### Dozzle
No first-run wizard — it uses the mounted `users.yml`. Confirm login works as the backstop
behind Cloudflare Access.

## Upgrade

1. Bump the `FROM …:<tag>` in `infra/kamal/tools/<tool>/Dockerfile` (check the upstream release
   notes first; update the pin table in [overview.md](overview.md)).
2. `infra/bin/deploy-tool <tool> <env>`.
3. Verify (UI loads, healthcheck green). For Beszel/Uptime Kuma, the SQLite volume persists
   across the upgrade. **Take a backup first** for major version bumps (`infra/bin/tools-backup-now <env>`).

## Rollback

- **Fast:** `cd infra/kamal/tools/<tool> && kamal rollback -d <env>` (Kamal keeps the previous
  container/version).
- **Explicit:** revert the `FROM` tag in the `Dockerfile` and `infra/bin/deploy-tool …` again.
- For Beszel/Uptime Kuma, a bad data migration may also need a **data restore** — see
  [backups.md](backups.md). SQLite schemas rarely downgrade cleanly; prefer rolling forward.

## Validate config without deploying

```bash
cd infra/kamal/tools/dozzle && kamal config -d dev   # renders the merged config
```
CI runs this for every tool plus `tofu fmt`/`validate` on PRs — see
`.github/workflows/tools-config-check.yml`.
