# Internal Tools Backups

Ansible configures the tools backup timer. Tool state lives under `/srv/runsheet/tools` on the VM and backup archives under `/srv/runsheet/backups/tools`.

Run a backup now:

```bash
infra/scripts/tools-backup-now dev
```

Recovery:

1. Provision the host with Ansible.
2. Stop the affected tool container.
3. Restore its data directory from the selected archive.
4. Redeploy the tool with Taskfile.
5. Verify Cloudflare Access and tool health.

Cloudflare DNS/Access state is in the OpenTofu R2 backend and HCL under `infra/tofu`.
