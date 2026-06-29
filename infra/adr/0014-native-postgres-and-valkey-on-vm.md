# 0014. Native PostgreSQL 18 + Valkey on the VM; retire Cloud SQL

## Status

Accepted — 2026-06-29. Supersedes [ADR 0003](0003-use-cloud-sql-not-self-hosted-postgres.md) (managed Cloud SQL).
Realised in the `infra/ansible/roles/{postgres,valkey,pgbackrest}` roles. Builds on [ADR 0013](0013-self-hosted-vm-ansible-kamal.md).

## Context

With the backend moving to a self-hosted VM (ADR 0013), a managed Cloud SQL instance in a different cloud would mean
cross-cloud latency, egress, and continued GCP coupling. The app uses a single Postgres database via `postgres`/Drizzle,
and the new messaging layer (ADR 0015) needs a Redis-compatible broker.

## Decision

Run **PostgreSQL 18** natively on the VM (PGDG apt repo), managed by Ansible, and **Valkey** as a pinned Docker
container managed by a systemd unit (Ansible-owned, not Kamal). Both bind to `127.0.0.1` **and the Docker bridge
gateway only** — never a public interface — so the bridged Kamal `api`/`worker` containers reach them via
`host.docker.internal`, while UFW + explicit `DOCKER-USER` iptables rules + `pg_hba`/`requirepass` keep them off the
public internet. Backups use **pgBackRest** (local stanza for dev; off-box S3/R2 required before production is
considered safe). Postgres is tuned conservatively for the 4 GB dev box with WAL settings suited to pgBackRest.

## Consequences

- No managed-DB bill; full control and co-location with the app (loopback latency).
- Operator owns backups/PITR/upgrades — pgBackRest + tested restore are mandatory before prod.
- The host↔container networking (bridge gateway + `host.docker.internal`, firewalled) is a deliberate, documented
  detail that `infra/bin/verify` asserts (public unreachable; bridge reachable).

## Alternatives considered

- **Keep Cloud SQL, reach it cross-cloud** — rejected: latency, egress cost, and the GCP coupling we are removing.
- **Run Postgres in a Docker container** — rejected: native is simpler to back up/tune on a single box and matches the spec.
- **Managed Valkey/Redis (e.g. Upstash/ElastiCache)** — deferred: a local pinned container is sufficient and portable; revisit if HA is needed.
