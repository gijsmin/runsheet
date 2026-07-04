# Deployment Readiness

[Rec] This is the first real observability rollout checklist. It does not
deploy, run `tofu apply`, add secrets, enable frontend telemetry, enable the
Postgres receiver, or add dashboard/alert automation.

## Current Status

- Monitoring Terraform/OpenTofu stack exists at `infra/tofu/envs/monitoring`.
- SigNoz, nginx, and gateway collector Ansible config exists.
- Local app VM collector Kamal tool exists.
- API and worker Kamal env are wired to
  `http://host.docker.internal:4318`.
- Smoke test exists at `infra/scripts/observability-smoke-test`.
- Manual dashboard setup docs exist in [17 Dashboards](17-dashboards.md).
- Manual alert setup docs exist in [18 Alert Rules](18-alert-rules.md).
- Postgres receiver remains disabled.
- Browser telemetry remains disabled.

## Rollout Order

1. Replace monitoring OpenTofu placeholders:
   - `gcp_project_id`
   - `admin_cidrs`
   - any approved sizing or region changes
2. Plan/apply `infra/tofu/envs/monitoring` only after explicit approval.
3. Copy `infra/ansible/inventory/monitoring.yml.example` to
   `infra/ansible/inventory/monitoring.yml` and set the monitoring static IP.
4. Create encrypted monitoring secrets:
   - `infra/secrets/monitoring/signoz.env.enc`
5. Create encrypted app collector secrets:
   - `infra/secrets/dev/otel-collector.env.enc`
   - `infra/secrets/prd/otel-collector.env.enc` when production is ready
6. Provision the monitoring VM with Ansible:

   ```bash
   cd infra/ansible
   ansible-playbook -i inventory/monitoring.yml playbooks/monitoring.yml
   ```

7. Deploy `docker-socket-proxy` on app VMs if container metrics are needed.
8. `otel-collector` on app VMs is provisioned by `provision-server` (Ansible role,
   host network) — not a separate deploy step.
9. Deploy API and worker with the existing OTEL env.
10. Run the smoke test:

    ```bash
    infra/scripts/observability-smoke-test dev
    infra/scripts/observability-smoke-test prd
    ```

11. Create manual dashboards from [17 Dashboards](17-dashboards.md).
12. Create manual alerts from [18 Alert Rules](18-alert-rules.md).
13. Tune dashboards and alert thresholds after 1-2 weeks of real telemetry.

## Blocking Items

- Monitoring OpenTofu still has GCP project and admin CIDR placeholders.
- Monitoring secrets must be created before provisioning:
  - Cloudflare Origin certificate PEM
  - Cloudflare Origin private key PEM
  - shared server OTLP ingest token
- App collector secrets must be created before collector deployment:
  - shared server OTLP ingest token
  - Valkey monitor password
- Production app/tool Kamal configs still contain prd IP placeholders until the
  production VM is ready.

## Safety Checks

- `monitoring.runsheet.events` is protected by Cloudflare Access.
- `otel.runsheet.events` has no Cloudflare Access app.
- Public ingress exposes HTTPS `443` only.
- Raw public `8080`, `4317`, and `4318` are not exposed.
- SigNoz raw UI/OTLP ports bind to loopback on the monitoring VM.
- API and worker endpoint is `http://host.docker.internal:4318`.
- API and worker containers have `host.docker.internal:host-gateway` or an
  equivalent ExtraHosts mapping.
- Backend telemetry service names are `api` and `worker`.
- Environment is represented by `deployment.environment=dev|prd`.
- Sentry, Dozzle, Beszel, and Uptime Kuma are not active target tools.
- Runsheet runtime must keep working if SigNoz or the collectors are down.

## Validation Before Rollout

```bash
./infra/scripts/validate-infra
./infra/scripts/kamal-render-check
bash -n infra/scripts/observability-smoke-test
git diff --check
```

For monitoring root validation specifically:

```bash
tofu -chdir=infra/tofu/envs/monitoring init -backend=false -input=false
tofu -chdir=infra/tofu/envs/monitoring validate
```

## Follow-Ups

- Postgres receiver with a dedicated monitor user.
- Browser telemetry after backend observability is deployed and smoke-tested.
- Dashboard automation after live SigNoz schema/version is verified.
- Alert automation after live SigNoz schema/version and state ownership are
  verified.
- Cloudflare-only origin firewalling for monitoring hostnames.
- Future `prd2` stack and manual failover procedure.
