# Runsheet Deploy — Caveman Runbook

Full flow: fresh GCP VM → provision → deploy → cut over. One project `ado-prd`,
all VMs GCP `europe-west4`, names `run-dev`/`run-prd`/`run-monitoring`. AWS dead as
app-VM target (SES only). Background: [docs/overview.md](docs/overview.md),
[ADR 0018](adr/0018-gcp-vm-consolidation.md).

Mac. Run from repo root. Steps below use `dev`; prod same, gated (see Prod).

## 0. Tools (once)

```bash
brew install opentofu google-cloud-sdk ansible kamal sops age
```

## 1. Creds (each shell)

```bash
gcloud auth application-default login                    # GCP
gcloud services enable compute.googleapis.com iam.googleapis.com --project ado-prd
export AWS_ACCESS_KEY_ID=<r2-key>                        # R2 state bucket runsheet-tfstate
export AWS_SECRET_ACCESS_KEY=<r2-secret>
export ANSIBLE_PRIVATE_KEY_FILE=~/.ssh/id_ed25519        # your SSH key
# SOPS age key is NOT needed yet — set it up in §5b, before provision (step 6).
```

## 2. Create VM

```bash
curl -s ifconfig.me                                      # your IP → put in tfvars admin_cidrs
# edit infra/tofu/envs/dev/gcp/terraform.tfvars: admin_cidrs = ["<ip>/32"]
./infra/scripts/tofu-run apply dev gcp                   # creates run-dev (BILLABLE)
tofu -chdir=infra/tofu/envs/dev/gcp output -raw static_ip; echo   # note the IP
```

## 3. SSH key onto VM (GCP does not auto-add)

```bash
gcloud compute instances add-metadata run-dev --zone europe-west4-a --project ado-prd \
  --metadata ssh-keys="ubuntu:$(cat ~/.ssh/id_ed25519.pub)"
```

## 4. Wire inventory

```
edit infra/ansible/inventory/dev.yml → ansible_host: <IP from step 2>
```

## 5. Bootstrap (deploy user + SSH hardening)

```bash
./infra/scripts/bootstrap-server dev
```

## 5b. Secrets (SOPS + age) — before step 6

You need an **age key** at `~/.config/sops/age/keys.txt` (a keypair file, NOT a
"sops file"). It decrypts `infra/secrets/<env>/*.env.enc`. Point sops at it once,
in `~/.zshrc`:

```zsh
export SOPS_AGE_KEY_FILE="$HOME/.config/sops/age/keys.txt"
```

**Never use `pbpaste` for the key** — it writes whatever is on the clipboard
(usually a command) into the file. Pick A or B.

### A. You already have the operator key

Open the file in an editor and paste the three key lines (`# created…`,
`# public key: age1…`, `AGE-SECRET-KEY-1…`):

```bash
mkdir -p ~/.config/sops/age && ${EDITOR:-nano} ~/.config/sops/age/keys.txt
age-keygen -y ~/.config/sops/age/keys.txt   # must print an age1… (errors if the file is junk)
```

That printed `age1…` must equal the recipient in [secrets/.sops.yaml](secrets/.sops.yaml).

### B. Make a fresh key (lost / clean start)

Generate straight to the file — no clipboard (`age-keygen -o` refuses to
overwrite, so clear any stale file first):

```bash
mkdir -p ~/.config/sops/age && rm -f ~/.config/sops/age/keys.txt
age-keygen -o ~/.config/sops/age/keys.txt
PUB=$(age-keygen -y ~/.config/sops/age/keys.txt)
```

Point `.sops.yaml` at it, then (re)encrypt each secret from its plaintext source
(the old `.env.enc` were on a different key — recreate, don't decrypt):

```bash
sed -i '' "s|^\\( *age:\\).*|\\1 $PUB|" infra/secrets/.sops.yaml
for n in postgres valkey api worker otel-collector pgbackrest; do
  cp "infra/secrets/dev/$n.decrypted.env" "infra/secrets/dev/$n.env.enc"
  sops -e -i --age "$PUB" --input-type dotenv --output-type dotenv "infra/secrets/dev/$n.env.enc"
done
```

### Verify (either path), then step 6

```bash
sops -d --input-type dotenv --output-type dotenv infra/secrets/dev/postgres.env.enc | head
```

`--input-type dotenv` is required — without it sops guesses JSON and errors on the
first line (`invalid character 'P'`). Provision needs `postgres`+`valkey`+`otel-collector`
(+`pgbackrest`); deploy needs `api`+`worker`. Never commit a decrypted `*.env` or
`*.decrypted.env` — only `*.env.enc`. After a re-key, commit `.sops.yaml` + the
`*.env.enc` together.

## 6. Provision (docker, postgres, valkey, otel-collector, backups)

```bash
sops -d --input-type dotenv --output-type dotenv infra/secrets/dev/postgres.env.enc | head  # verify key works
./infra/scripts/provision-server dev
```

## 7. Deploy tools + apps

```bash
# The otel-collector comes up in step 6 (Ansible role, host network) — not a Kamal tool.
./infra/scripts/deploy-tool docker-socket-proxy dev
./infra/scripts/deploy-app api dev <git-sha>             # fresh VM: pass a built image SHA
./infra/scripts/deploy-app worker dev <git-sha>
```

Later config/secret-only redeploys: drop `<git-sha>` (resolves running image).

## 8. Switch DNS

```
point api.dev.runsheet.events → <IP> in Cloudflare
prefer a managed A record in infra/tofu/envs/dev/cloudflare/dns
```

## 9. Smoke test

```bash
./infra/scripts/observability-smoke-test dev
curl -fsS https://api.dev.runsheet.events/health
```

## 10. Kill old AWS dev VM

Only after smoke green. Delete manually in AWS console. No import, no `tofu destroy`.

## Prod (later, gated)

Same flow, `prd` stack, always-on (no schedule). Do only after dev proven.

```bash
./infra/scripts/tofu-run apply prd gcp                   # run-prd, approval-gated
gcloud compute instances add-metadata run-prd --zone europe-west4-a --project ado-prd \
  --metadata ssh-keys="ubuntu:$(cat ~/.ssh/id_ed25519.pub)"
# inventory prd.yml → new IP ; then:
./infra/scripts/bootstrap-server prd
./infra/scripts/provision-server prd
./infra/scripts/deploy-app api prd <git-sha>
./infra/scripts/deploy-app worker prd <git-sha>
# cut api.runsheet.events → run-prd IP. prd2 NOT created.
```

## Monitoring VM (run-monitoring)

Separate stack: own tofu root + own R2 state, own playbook `monitoring.yml`
(self-contained — bootstrap **and** SigNoz in one; no `site.yml`, no Kamal).
The wrapper scripts reject `monitoring` (`require_env` = dev|prd only), so use raw
`tofu`/`ansible-playbook`. **⚠️ tofu root marked "future / do not apply" — run only
when going live.**

### M1. Create VM (own state, no wrapper)

Prereqs — this apply also creates Cloudflare DNS + Access (dev/prd don't):

- `export CLOUDFLARE_API_TOKEN=<token>` — scopes **Zone → DNS: Edit** + **Account →
  Access: Apps and Policies: Edit**. Empty `provider "cloudflare" {}` reads it from env;
  missing/unscoped = `403 Authentication error`.
- GCP `SSD_TOTAL_GB` quota (europe-west4, default 500). `pd-balanced` counts as SSD.
  run-monitoring adds **boot 80 + data 100 = 180**; with run-dev (280) that's 460 —
  fits. Bigger `data_disk_size_gb` may need a quota bump (`SSD_TOTAL_GB exceeded`).

```bash
curl -s ifconfig.me                                       # your IP → tfvars admin_cidrs
# edit infra/tofu/envs/monitoring/terraform.tfvars: admin_cidrs = ["<ip>/32"]
tofu -chdir=infra/tofu/envs/monitoring init
tofu -chdir=infra/tofu/envs/monitoring apply              # VM + data disk + DNS + Access (BILLABLE)
tofu -chdir=infra/tofu/envs/monitoring output -raw monitoring_static_ip; echo
```

DNS (`monitoring.`/`otel.runsheet.events`) is managed here — **no manual DNS step**.

### M2. SSH key onto VM (zone `-b`, not `-a`)

```bash
gcloud compute instances add-metadata run-monitoring --zone europe-west4-b --project ado-prd \
  --metadata ssh-keys="ubuntu:$(cat ~/.ssh/id_ed25519.pub)"
```

### M3. Inventory

```bash
cp infra/ansible/inventory/monitoring.yml.example infra/ansible/inventory/monitoring.yml
# set ansible_host + public_ip = static IP from M1  (monitoring.yml is gitignored)
```

### M4. Secrets (SOPS) — age key from §5b applies

`signoz.env.enc` holds 3 values (keys in `signoz.env.enc.example`):
`RUNSHEET_OTEL_SERVER_TOKEN` (**must match** dev/prd otel-collector — the assembly below
reuses it) plus a **Cloudflare Origin CA** cert+key for `monitoring.`/`otel.runsheet.events`.

Generate the cert: Cloudflare → `runsheet.events` → SSL/TLS → **Origin Server** →
**Create Certificate** → hostnames `monitoring.runsheet.events` + `otel.runsheet.events`
(or `*.runsheet.events`), 15y. Paste the two PEM blocks into the gitignored drop-zone
(`secrets/**/*.pem`; private key shown once):

```bash
$EDITOR infra/secrets/monitoring/origin-cert.pem          # ← "Origin Certificate" block
$EDITOR infra/secrets/monitoring/origin-key.pem           # ← "Private Key" block
```

Assemble + encrypt — reuses the dev otel token, one-line-`\n`-escapes each PEM. Two
safety points: pass `--age` explicitly (sops looks for `.sops.yaml` from CWD up and won't
find the nested `infra/secrets/.sops.yaml` from repo root → "config file not found"), and
build the plaintext in a `mktemp` file so a failed encrypt never leaves a plaintext key at
the tracked path:

```bash
export SOPS_AGE_KEY_FILE="$HOME/.config/sops/age/keys.txt"
d=infra/secrets/monitoring
REC=age1f7zx2h42eytx7qs6gcmxkx09hqp0l9379y3aexe0rxjvea509fzqku28e0   # recipient in secrets/.sops.yaml
CERT=$(awk '{printf "%s\\n",$0}' "$d/origin-cert.pem")
KEY=$(awk '{printf "%s\\n",$0}' "$d/origin-key.pem")
TOKEN=$(sops -d --input-type dotenv --output-type dotenv infra/secrets/dev/otel-collector.env.enc | sed -n 's/^RUNSHEET_OTEL_SERVER_TOKEN=//p')
tmp=$(mktemp)
# NO quotes around the values — sops's dotenv store keeps quote chars literally, which
# would prepend a stray `"` to the PEM and make nginx reject the cert (521 at the edge).
{ printf 'SIGNOZ_ORIGIN_CERT_PEM=%s\n' "$CERT"
  printf 'SIGNOZ_ORIGIN_KEY_PEM=%s\n'  "$KEY"
  printf 'RUNSHEET_OTEL_SERVER_TOKEN=%s\n' "$TOKEN"; } > "$tmp"
sops -e --age "$REC" --input-type dotenv --output-type dotenv "$tmp" > "$d/signoz.env.enc"
rm -f "$tmp"
grep -q sops "$d/signoz.env.enc" && echo "encrypted ✓" || { echo "NOT ENCRYPTED"; rm -f "$d/signoz.env.enc"; }
```

Zone SSL/TLS mode must be **Full (strict)** so the edge uses this origin cert.

### M5. Provision (first touch as ubuntu — one playbook does it all)

Needs `SOPS_AGE_KEY_FILE` set (§5b). `sops exec-env` has **no** `--input-type` flag and
mis-reads a `.enc` file as JSON — feed it a `.env`-extensioned copy (stays encrypted):

```bash
cd infra/ansible
printf 'deploy_ssh_public_keys:\n  - "%s"\n' "$(cat ~/.ssh/id_ed25519.pub)" > /tmp/mon-keys.yml
cp ../secrets/monitoring/signoz.env.enc /tmp/signoz.env    # .env ext → sops uses dotenv store
sops exec-env /tmp/signoz.env \
  'ansible-playbook -i inventory/monitoring.yml playbooks/monitoring.yml -e ansible_user=ubuntu -e @/tmp/mon-keys.yml'
rm -f /tmp/signoz.env
cd - >/dev/null
```

Re-runs: drop `-e ansible_user=ubuntu` (deploy user + SSH hardening now in place);
keep the secrets + keys. Roles are idempotent.

### M6. Smoke

```bash
open https://monitoring.runsheet.events                   # SigNoz UI (Cloudflare Access gate)
# app VMs ship traces via otel.runsheet.events (otel-collector, provisioned in step 6).
# quick ingest self-test (200 = path OK; token from dev otel-collector secret):
#   curl -X POST https://otel.runsheet.events/v1/traces -H "Authorization: Bearer <token>" \
#     -H 'Content-Type: application/json' -d '{"resourceSpans":[]}'
```

### M7. Reset the telemetry store (SigNoz migration desync)

If the UI errors with ClickHouse `code: 60 UNKNOWN_TABLE` (e.g. missing
`signoz_metadata.distributed_column_evolution_metadata`) or the migrator loops on
`code: 242 … readonly … not found in zookeeper`, ClickHouse and Keeper volumes desynced —
usually from restarting SigNoz **mid-migration** (a clean M1→M6 run starts it once and
avoids this). Wipe those two volumes; the postgres **metastore is kept, so the login
survives**. Foundry re-casts on start and migrations run clean:

```bash
ssh deploy@<monitoring-ip>
sudo systemctl stop runsheet-signoz
sudo docker volume rm signoz-telemetrystore-0-0-data signoz-telemetrykeeper-0-data
sudo systemctl start runsheet-signoz
# verify (wait ~1 min): table exists + no 242
sudo docker exec signoz-telemetrystore-clickhouse-0-0 clickhouse-client \
  -q "EXISTS signoz_metadata.distributed_column_evolution_metadata"   # -> 1
```

Telemetry data is lost (it's ephemeral); ansible/config is untouched, so re-running the
playbook afterward stays idempotent.

## Telemetry data flow (app VMs → SigNoz)

```
api/worker (OTEL SDK) ──http──▶ host.docker.internal:4318
  └ app-VM otel-collector  (--network host, runs as root)      [roles/otel-collector]
       ├ filelog  /var/lib/docker/containers/*-json.log   → container logs
       ├ hostmetrics / docker_stats / redis(valkey)       → infra metrics
       └ otlphttp ──▶ run-monitoring.<zone>.c.<project>.internal:4319   (private VPC)
            └ gateway (0.0.0.0:4319) ──▶ SigNoz ingester ──▶ ClickHouse ──▶ SigNoz UI
```

All applied by `provision-server dev|prd` — no manual steps. The four pieces that make it
work out of the box (each was a footgun; now baked into the roles):

- **Collector binds `0.0.0.0:4318`**, not a single bridge IP. Kamal runs apps on a custom
  docker network (172.18.x), not docker0 (172.17.x) — a single-bridge bind silently drops
  app telemetry. External :4318 stays closed (cloud firewall + UFW).
- **Collector runs as root** (`--user 0:0`). `/var/lib/docker/containers` is `0710 root:root`;
  the image's uid 10001 can't read it → no logs. Root lets `filelog` read container logs.
- **UFW allows 4318 from the bridge subnet only** (`firewall_bridge_allowed_tcp_ports`) —
  app→collector is host-directed traffic that hits UFW INPUT (default deny).
- **App VMs export to the internal gateway** (`otel_export_endpoint` in the inventory →
  `run-monitoring…internal:4319`), gated by the tag-scoped GCP firewall + UFW 4319 on the
  monitoring VM. No public `otel.runsheet.events` round-trip for same-VPC VMs.

Verify on an app VM (all > 0 after some traffic; `otelcol_exporter_send_failed_*` = 0):

```bash
ssh deploy@<app-ip>
curl -s localhost:8888/metrics | grep -E 'otelcol_receiver_accepted_(spans|metric_points|log_records)'
curl -s localhost:8888/metrics | grep -E 'otelcol_exporter_(sent|send_failed)_spans'
```

**Known gap — API HTTP-request spans.** Worker traces (manual `withJobSpan`), all metrics,
and logs flow. But api HTTP spans don't appear: `run.ts` inits OpenTelemetry *after* the
static `@runsheet/observability` import has already loaded node `http` (via its OTLP
exporter), so `require-in-the-middle` never patches Fastify. Fix is app-side — preload OTEL
before any app code: `node --import ./dist/instrument.js dist/run.js`. Also `/health`,
`/ready`, `/readiness` are excluded from tracing by design — test a real route.

## Ops cheatsheet

```bash
./infra/scripts/validate-infra                 # local checks, no applies/secrets
./infra/scripts/tofu-run plan dev gcp          # preview changes
./infra/scripts/backup-now dev                 # immediate pgBackRest backup
./infra/scripts/rollback-app api dev           # roll back a deploy
sops infra/secrets/dev/api.env.enc             # edit a secret
```

## CI/CD (GitHub, no local commands)

Dev auto-deploys affected apps from `main`. Prod manual + approval:
`deploy-prd.yml` (promote SHA), `migrations.yml` (only DB path), `infra-apply.yml`.
Pages (`web`/`dashboard`/`external`): `deploy-pages.yml` (Wrangler), never Kamal.

## Disaster recovery

```bash
./infra/scripts/tofu-run apply dev gcp     # 1. replacement VM
./infra/scripts/bootstrap-server dev       # 2. bootstrap + provision
./infra/scripts/provision-server dev
# 3. restore Postgres from pgBackRest
./infra/scripts/deploy-app api dev <git-sha>   # 4. redeploy (immutable SHA)
./infra/scripts/deploy-app worker dev <git-sha>
# 5. verify DNS, Access, health, Postgres, Valkey, backups
```

## Gotchas

- Dev VM auto start **09:00** / stop **22:00** Europe/Amsterdam. Off-window =
  unreachable, deploys fail. Prod always on.
- GCP does not add SSH keys like AWS key pairs → step 3 mandatory.
- One project `ado-prd`; separation by root/DNS/label/name/tag, not project.
- State bucket `runsheet-tfstate` (R2). Never rename state keys.
- Never deploy `latest`; migrations run separately from deploy.
