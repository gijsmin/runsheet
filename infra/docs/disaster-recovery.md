# Disaster Recovery

Backups are host-level operational responsibilities configured by Ansible.

Useful commands:

```bash
task infra:backup ENV=dev
infra/scripts/restore-check dev
```

Restore outline:

1. Provision or replace the AWS VM through the documented OpenTofu import/provision path.
2. Bootstrap and provision the host with Ansible.
3. Restore Postgres from pgBackRest.
4. Restore tool data from `/srv/runsheet/backups/tools` if needed.
5. Redeploy `api`, `worker`, and tools with Kamal using immutable image tags.
6. Verify DNS, Cloudflare Access, API health, worker health, Postgres, Valkey, and backup timers.

Production restore is manual and should be rehearsed before relying on it.
