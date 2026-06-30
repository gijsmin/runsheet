# Internal tooling stack — backups & restore

Only **Beszel** and **Uptime Kuma** hold state (embedded SQLite). Dozzle and the
docker-socket-proxy are stateless. This is a **real, implemented** backup — not a claim.

## What is backed up

| Item | How | Where |
|------|-----|-------|
| Beszel hub data (`/srv/runsheet/tools/beszel`) | SQLite online `.backup` + tar | local repo; R2 if configured |
| Uptime Kuma data (`/srv/runsheet/tools/uptime-kuma`) | SQLite online `.backup` + tar | local repo; R2 if configured |
| Beszel **agent** cache (`…/beszel-agent`) | **not** backed up (re-pairs from KEY/TOKEN) | — |
| Dozzle | nothing to back up (stateless) | — |
| Kamal config + wrapper Dockerfiles | **git** | repo |
| Secrets (`tools-*.env.enc`) | **git, SOPS-encrypted** (decrypt with the age key) | repo + your age key |
| Cloudflare DNS / Access | **Terragrunt state** on R2 + the HCL in git | repo + R2 |

The age private key and the GHCR token are **not** in the repo — keep them in your password
manager / CI secrets. Without the age key the encrypted secrets cannot be restored.

## How it runs

`infra/ansible/roles/tools` installs a systemd **oneshot + timer**
(`runsheet-tools-backup.{service,timer}`) that runs `/usr/local/bin/runsheet-tools-backup`
**daily at 03:00 UTC** (offset from pgBackRest's 02:30). The script:

1. For each stateful dir: takes a **consistent online** copy of every `*.db` via
   `sqlite3 … ".backup"` (handles WAL, no downtime), and copies the rest of the tree excluding
   the live `*.db`/`-wal`/`-shm` (so the archive can't contain a torn database).
2. Writes a timestamped `tools-<UTC>.tar.gz` to `/srv/runsheet/backups/tools/`.
3. Prunes local archives older than **14 days** (`tools_backup_retention_days`).
4. If an off-box R2 repo is configured, copies the archive to `s3://<bucket>/tools/`.

### Off-box copy (R2) — REQUIRED before production

Like pgBackRest, dev defaults to a **local-only** repo (on-box, **not** disaster-safe). For
prd, set the R2 vars (from decrypted SOPS) so the daily archive is copied off-box:

```bash
ansible-playbook -i infra/ansible/inventory/prd.yml infra/ansible/playbooks/tools.yml \
  -e tools_backup_s3_bucket=runsheet-backups \
  -e tools_backup_s3_endpoint=https://<acct>.eu.r2.cloudflarestorage.com \
  -e tools_backup_s3_access_key_id=… -e tools_backup_s3_secret_access_key=…   # from SOPS
```

This writes `/etc/runsheet/tools-backup.env` (mode 0600) which the service loads.

## On-demand backup

```bash
infra/bin/tools-backup-now dev      # runs the service now + prints the last journal lines + ls
```

Always take one before a major Beszel/Uptime Kuma version bump.

## Restore

1. **Stop the tool** so SQLite isn't open:
   ```bash
   ssh deploy@<vm>  'docker stop runsheet-beszel'      # or runsheet-uptime-kuma
   ```
2. **Fetch + unpack** the archive into a staging dir:
   ```bash
   ssh deploy@<vm>
   sudo mkdir -p /tmp/restore && cd /tmp/restore
   sudo tar -xzf /srv/runsheet/backups/tools/tools-<UTC>.tar.gz      # or pull from R2 first
   # layout inside: ./beszel/… and ./uptime-kuma/…
   ```
3. **Replace the data dir** (back up the current one first):
   ```bash
   sudo mv /srv/runsheet/tools/uptime-kuma /srv/runsheet/tools/uptime-kuma.bak
   sudo mkdir -p /srv/runsheet/tools/uptime-kuma
   sudo cp -a /tmp/restore/uptime-kuma/. /srv/runsheet/tools/uptime-kuma/
   ```
4. **Start the tool** and verify:
   ```bash
   ssh deploy@<vm> 'docker start runsheet-uptime-kuma'
   ```
   Then open the UI / hit the healthcheck. If good, remove the `.bak` dir.

> The `.backup`-produced `*.db` is a complete, consistent database — restoring it (plus the
> non-db files from the tarball) reconstitutes the tool's state at backup time. Monitoring
> history between the last backup and the incident is lost; this is acceptable for these tools.

## Verify the backup works

Periodically: `infra/bin/tools-backup-now dev`, copy the archive to a scratch box, unpack, and
open the `.db` with `sqlite3 <file> '.tables'` to confirm it's readable.
