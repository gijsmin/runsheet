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
first line (`invalid character 'P'`). Provision needs `postgres`+`valkey`
(+`pgbackrest`); deploy needs `api`+`worker`. Never commit a decrypted `*.env` or
`*.decrypted.env` — only `*.env.enc`. After a re-key, commit `.sops.yaml` + the
`*.env.enc` together.

## 6. Provision (docker, postgres, valkey, backups)

```bash
sops -d --input-type dotenv --output-type dotenv infra/secrets/dev/postgres.env.enc | head  # verify key works
./infra/scripts/provision-server dev
```

## 7. Deploy tools + apps

```bash
# dev is now GCP: edit infra/kamal/tools/otel-collector/config/deploy.dev.yml →
#   RUNSHEET_CLOUD_PROVIDER=gcp, RUNSHEET_CLOUD_REGION=europe-west4
./infra/scripts/deploy-tool docker-socket-proxy dev
./infra/scripts/deploy-tool otel-collector dev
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
