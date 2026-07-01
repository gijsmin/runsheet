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
- directories for apps/tools/backups.

It does not deploy application containers. Kamal owns containers.

Commands:

```bash
task infra:bootstrap ENV=dev
task infra:provision ENV=dev
ansible-playbook -i infra/ansible/inventory/dev.yml infra/ansible/playbooks/site.yml --syntax-check
```

Inventory currently stays explicit. Syncing inventory from OpenTofu outputs is a follow-up after AWS imports are complete.
