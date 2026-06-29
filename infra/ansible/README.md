# Runsheet VM provisioning (Ansible)

Provisions a fresh **AWS EC2** VM (Ubuntu 24.04 LTS, amd64/x86_64 — DEV is `run-dev`,
t3a.medium) into the state Kamal expects: `apps/api` + `apps/worker` are deployed
**later by Kamal** (not by Ansible), backed by **native PostgreSQL 18** and **Valkey**.

See [`infra/adr/0013-self-hosted-vm-ansible-kamal.md`](../adr/0013-self-hosted-vm-ansible-kamal.md)
and [`infra/adr/0016-sops-age-ghcr-kamal-by-sha.md`](../adr/0016-sops-age-ghcr-kamal-by-sha.md).

## Prerequisites

```bash
# Install the required collections (NOT assumed preinstalled).
ansible-galaxy collection install -r infra/ansible/requirements.yml
```

- `inventory/dev.yml` — dev VM `run-dev` (currently `63.180.167.231`; switch to the
  Elastic IP once attached). Bootstrap connects as `ubuntu` with the `run-sh-key` key pair.
- `inventory/prd.yml` — copy from `prd.yml.example`; gitignored so a real prod IP
  is never committed.
- Secrets (`postgres_*`, `valkey_password`, optional `pgbackrest_s3_*`) come from
  **decrypted SOPS** at provision time. Pass them with `-e @secrets.yml` and treat
  that file as transient (gitignored).

## Connection model

1. **bootstrap.yml** connects as the image admin (`bootstrap_user`, default
   `ubuntu`) with `become`. It runs `users` → `security`: create the `deploy`
   user + install its SSH key, **then** harden SSH (disable password auth). The
   key is installed before password auth is disabled — no lockout.
2. **Everything else** connects as `deploy` (inventory `ansible_user`) with
   `become` (passwordless sudo).

## Run order

```bash
cd infra/ansible

# 1) First touch (creates deploy, hardens SSH). Provide the deploy public key(s).
ansible-playbook -i inventory/dev.yml playbooks/bootstrap.yml \
  -e 'deploy_ssh_public_keys=["ssh-ed25519 AAAA... operator","ssh-ed25519 AAAA... ci"]'

# 2) Full provision (idempotent, re-runnable). Provide secrets from SOPS.
ansible-playbook -i inventory/dev.yml playbooks/site.yml -e @secrets.yml
```

`site.yml` imports: `app-server.yml` (common, users, security, docker, firewall,
kamal) → `postgres.yml` → `valkey.yml` → `backups.yml`.

## Security-critical design

- **SSH** (`security` role): key-only (`PasswordAuthentication no`,
  `PermitRootLogin no`, `KbdInteractiveAuthentication no`), `AllowUsers deploy`,
  fail2ban sshd jail, unattended security upgrades.
- **PostgreSQL** (`postgres` role): `listen_addresses = 'localhost,<bridge
  gateway>'` (never `0.0.0.0`/`*`); `pg_hba.conf` allows the app role only from
  the Docker bridge subnet with `scram-sha-256`. Bridged Kamal containers reach
  it via `host.docker.internal`.
- **Valkey** (`valkey` role): pinned container under systemd, bound to
  `127.0.0.1` + the bridge gateway only, `--requirepass`, AOF on.
- **Firewall** (`firewall` role): UFW default-deny in / allow out (22/80/443)
  **plus** explicit `DOCKER-USER` rules so Docker's iptables NAT cannot expose
  5432/6379 to the public interface (the bridge subnet still can).
- **Secrets**: all passwords are variables with `CHANGE_ME` defaults; roles
  `assert` they were overridden. Nothing real is committed.

## host.docker.internal

Kamal must add the host gateway mapping so api/worker resolve `host.docker.internal`
to the bridge gateway (then reach Postgres/Valkey). In the Kamal config:

```yaml
servers:
  ...
options:
  add-host: host.docker.internal:host-gateway
```
