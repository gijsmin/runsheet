# Ansible

Ansible owns host bootstrap and host configuration only.

It configures:

- deploy user,
- Docker,
- firewall/security packages,
- Postgres,
- Valkey,
- backup timers,
- log rotation,
- unattended upgrades,
- directories for apps/backups.
- the dedicated monitoring VM when `playbooks/monitoring.yml` is run manually.

It does not deploy application containers. Kamal owns containers.

Commands:

```bash
task infra:bootstrap ENV=dev
task infra:provision ENV=dev
ansible-playbook -i infra/ansible/inventory/dev.yml infra/ansible/playbooks/site.yml --syntax-check
tmpdir=$(mktemp -d)
cp infra/ansible/inventory/monitoring.yml.example "$tmpdir/monitoring.yml"
ansible-playbook -i "$tmpdir/monitoring.yml" infra/ansible/playbooks/monitoring.yml --syntax-check
```

Inventory currently stays explicit. Syncing inventory from OpenTofu outputs is a follow-up after AWS imports are complete.

`playbooks/monitoring.yml` is separate from `site.yml`. It provisions the Grafana
LGTM stack (Grafana, Loki, Tempo, Prometheus, Alloy gateway) as a Docker Compose
project behind nginx on the GCP monitoring VM. It must not be run as part of app
host provisioning.
