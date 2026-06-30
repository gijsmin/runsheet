# Runsheet VM provisioning (Ansible)

Brings a fresh **AWS EC2** VM (Ubuntu 24.04 LTS, amd64 — DEV is `run-dev`, t3a.medium)
to the state Kamal expects: a hardened `deploy` user, **PostgreSQL 18**, **Valkey 9**,
Docker, firewall, and backups. `apps/api` + `apps/worker` are deployed **later by Kamal**
(see [`../README.md`](../README.md)) — not by Ansible.

ADRs: [0013](../adr/0013-self-hosted-vm-ansible-kamal.md) ·
[0014](../adr/0014-native-postgres-and-valkey-on-vm.md) ·
[0016](../adr/0016-sops-age-ghcr-kamal-by-sha.md)

## Prerequisites

```bash
ansible-galaxy collection install -r infra/ansible/requirements.yml
```

- The EC2 key pair for the first login, e.g. `~/.ssh/run-sh-key.pem` — must be `chmod 600`.
- `inventory/<env>.yml` host IP matches the VM (dev pins `18.193.145.21` /
  `api.dev.runsheet.events`). For prd: `cp inventory/prd.yml.example inventory/prd.yml`.
- **Provision only:** `sops` + `age` installed, and `infra/secrets/<env>/{postgres,valkey}.env.enc`
  present (copy the `*.example`, fill in, encrypt with `infra/bin/encrypt-secret`).

## Connection model

- **Bootstrap** connects as `ubuntu` (the image admin), creates `deploy` + installs its key,
  **then** hardens SSH. One-shot: once hardened, only `deploy` may log in.
- **Everything else** connects as `deploy` (passwordless sudo).

Use the `infra/bin/*` wrappers — they load the repo Ansible config + roles, force the right
SSH user, and (provision) decrypt the SOPS secrets. `ANSIBLE_PRIVATE_KEY_FILE` is passed
through as `--private-key`.

## 1 · Bootstrap — first touch, once per fresh VM

```bash
ssh-keygen -R api.dev.runsheet.events                 # drop the old host key (reinstalled VM)
ANSIBLE_PRIVATE_KEY_FILE=~/.ssh/run-sh-key.pem infra/bin/bootstrap-server dev
ssh -i ~/.ssh/run-sh-key.pem deploy@api.dev.runsheet.events 'whoami && sudo -n true && echo ok'
```

`deploy`'s authorized key defaults to the public half of `ANSIBLE_PRIVATE_KEY_FILE`. To set
explicit operator/CI keys instead:

```bash
DEPLOY_SSH_PUBLIC_KEYS=$'ssh-ed25519 AAAA… operator\nssh-ed25519 AAAA… ci' \
  ANSIBLE_PRIVATE_KEY_FILE=~/.ssh/run-sh-key.pem infra/bin/bootstrap-server dev
```

## 2 · Provision — idempotent, re-runnable

```bash
ANSIBLE_PRIVATE_KEY_FILE=~/.ssh/run-sh-key.pem infra/bin/provision-server dev
```

Connects as `deploy`, decrypts the postgres + valkey SOPS secrets into a temp vars file, and
runs `site.yml`: common → users → security → docker → firewall → kamal → PostgreSQL 18 →
Valkey → pgBackRest.

## Security-critical design (enforced by the roles)

- **SSH** (`security`): key-only (`PasswordAuthentication no`, `PermitRootLogin no`),
  `AllowUsers deploy`, fail2ban sshd jail, unattended security upgrades.
- **PostgreSQL** (`postgres`): `listen_addresses = localhost,<bridge-gateway>` (never
  `0.0.0.0`/`*`); `pg_hba` allows the app role from the Docker bridge subnet only
  (`scram-sha-256`).
- **Valkey** (`valkey`): pinned container under systemd, bound to `127.0.0.1` + the bridge
  gateway only, `--requirepass`, AOF on.
- **Firewall** (`firewall`): UFW default-deny **plus** `DOCKER-USER` rules so Docker's NAT
  can't expose 5432/6379 publicly.
- **Secrets**: SOPS/age; every password defaults to `CHANGE_ME` and roles `assert` it was set.

## Notes

- **Bootstrap is one-shot** — after hardening, `ubuntu` is locked out; re-runs go through
  provision (connects as `deploy`).
- Kamal maps `host.docker.internal` to the bridge gateway so api/worker reach Postgres/Valkey
  (`options: { add-host: host.docker.internal:host-gateway }`).
- If the VM IP changes, update `inventory/<env>.yml`, `infra/hosts/<env>.yml`, and DNS.
