# Deployment Readiness

[Rec] This is the first real observability rollout checklist. It does not
deploy, run `tofu apply`, add secrets, enable frontend telemetry, enable
Postgres metrics, or add alert automation.

## Current Status

- Monitoring Terraform/OpenTofu stack exists at `infra/tofu/envs/monitoring`.
- The Grafana LGTM Docker Compose stack (Loki, Tempo, Prometheus, Grafana),
  nginx, and the Alloy gateway are provided by the `grafana-lgtm` Ansible role.
- The local app VM Alloy agent is provided by the `alloy` Ansible role.
- API and worker Kamal env are wired to
  `http://host.docker.internal:4318`.
- Smoke test exists at `infra/scripts/observability-smoke-test` (remote + local).
- 8 dashboards and 3 datasources are provisioned as code (see
  [17 Dashboards](17-dashboards.md)).
- Alert setup guidance exists in [18 Alert Rules](18-alert-rules.md); alert
  rules are not yet provisioned.
- Postgres metrics remain disabled.
- Browser telemetry remains disabled.

## Rollout Order

1. Validate infra locally: `./infra/scripts/validate-infra`.
2. Replace monitoring OpenTofu placeholders:
   - `gcp_project_id`
   - `admin_cidrs`
   - any approved sizing or region changes
3. Plan/apply `infra/tofu/envs/monitoring` only after explicit approval.
4. Copy `infra/ansible/inventory/monitoring.yml.example` to
   `infra/ansible/inventory/monitoring.yml` and set the monitoring static IP.
5. Create encrypted monitoring secrets:
   - `infra/secrets/monitoring/grafana-lgtm.env.enc`
     (`GRAFANA_ADMIN_USER/PASSWORD`, `ORIGIN_CERT_PEM`, `ORIGIN_KEY_PEM`,
     `RUNSHEET_OTEL_SERVER_TOKEN`)
6. Create encrypted app Alloy secrets:
   - `infra/secrets/dev/alloy.env.enc`
     (`RUNSHEET_OTEL_SERVER_TOKEN`, `VALKEY_MONITOR_PASSWORD`)
   - `infra/secrets/prd/alloy.env.enc` when production is ready
7. Provision the monitoring VM (`grafana-lgtm` role):

   ```bash
   task infra:monitoring:provision
   # or: infra/scripts/provision-monitoring
   ```

8. Deploy `docker-socket-proxy` on app VMs if container metrics are needed.
9. The local Alloy agent on app VMs is provisioned by `provision-server`
   (Ansible `alloy` role, host network) — not a separate deploy step.
10. Deploy API and worker with the existing OTEL env.
11. Run the smoke test:

    ```bash
    infra/scripts/observability-smoke-test dev
    infra/scripts/observability-smoke-test prd
    ```

12. Dashboards and datasources are already provisioned as code by the
    `grafana-lgtm` role (see [17 Dashboards](17-dashboards.md)); verify them in
    Grafana.
13. Create alerts from [18 Alert Rules](18-alert-rules.md).
14. Tune dashboards and alert thresholds after 1-2 weeks of real telemetry.

## Blocking Items

- Monitoring OpenTofu still has GCP project and admin CIDR placeholders.
- Monitoring secrets must be created before provisioning
  (`infra/secrets/monitoring/grafana-lgtm.env.enc`):
  - Grafana admin user/password
  - Cloudflare Origin certificate PEM
  - Cloudflare Origin private key PEM
  - shared server OTLP ingest token (`RUNSHEET_OTEL_SERVER_TOKEN`)
- App Alloy secrets must be created before agent deployment
  (`infra/secrets/<env>/alloy.env.enc`):
  - shared server OTLP ingest token (`RUNSHEET_OTEL_SERVER_TOKEN`)
  - Valkey monitor password (`VALKEY_MONITOR_PASSWORD`)
- Production app/tool Kamal configs still contain prd IP placeholders until the
  production VM is ready.

## Safety Checks

- `monitoring.runsheet.events` is protected by Cloudflare Access.
- `otel.runsheet.events` has no Cloudflare Access app.
- Public ingress exposes HTTPS `443` only.
- Raw public `3000`, `3100`, `3200`, `9090`, `4317`, and `4318` are not exposed.
- Grafana/Loki/Tempo/Prometheus/OTLP ports bind to loopback (or the Docker
  network) on the monitoring VM.
- API and worker endpoint is `http://host.docker.internal:4318`.
- API and worker containers have `host.docker.internal:host-gateway` or an
  equivalent ExtraHosts mapping.
- Backend telemetry service names are `api` and `worker`.
- Environment is represented by `deployment.environment=dev|prd`.
- Sentry, Dozzle, Beszel, and Uptime Kuma are not active target tools.
- Runsheet runtime must keep working if Grafana LGTM or the Alloy agents are
  down.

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

- Postgres metrics with a dedicated read-only monitor user (never reuse app DB
  creds).
- Browser telemetry after backend observability is deployed and smoke-tested.
- Grafana alert-as-code (`provisioning/alerting/`) after metric names are stable
  and notification-channel ownership is chosen.
- Cloudflare-only origin firewalling for monitoring hostnames.
- Future `prd2` stack and manual failover procedure.
