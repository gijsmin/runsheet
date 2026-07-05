# Runbooks

[Assumption] These checks become executable after the monitoring VM (Grafana
LGTM + Alloy gateway), local Alloy agents, DNS, and app env wiring are deployed.

## Post-Deploy Smoke Test

1. Run `infra/scripts/observability-smoke-test dev` or
   `infra/scripts/observability-smoke-test prd`.
2. Use `--send-span` only when `RUNSHEET_OTEL_SERVER_TOKEN` is already present
   in the shell.
3. Confirm the script reports:
   - `runsheet-alloy` (the local Alloy agent) running;
   - API and worker endpoint set to `http://host.docker.internal:4318`;
   - API and worker containers have a `host.docker.internal` ExtraHosts mapping;
   - `monitoring.runsheet.events` reachable and Cloudflare Access-protected;
   - `otel.runsheet.events` TLS and unauthenticated `401` for OTLP.

## Missing Telemetry

1. Run the smoke test for the affected environment.
2. Check API and worker container env for
   `OTEL_EXPORTER_OTLP_ENDPOINT=http://host.docker.internal:4318`.
3. Check API and worker container ExtraHosts for `host.docker.internal`.
4. Check the local Alloy agent logs on the app VM (`docker logs runsheet-alloy`).
5. Check the local Alloy agent export queue, retry, and dropped-data metrics.
6. Check `otel.runsheet.events` HTTPS routing.
7. Confirm Cloudflare Access is not enabled on `otel.runsheet.events`.
8. Check the Alloy gateway logs and Loki/Tempo/Prometheus ingest health on the
   monitoring VM.
9. In Grafana (Explore), filter by `service_namespace=runsheet`,
   `deployment_environment=dev|prd`, and `service_name=api|worker`.

## Alert Triage

1. Run `infra/scripts/observability-smoke-test dev` or
   `infra/scripts/observability-smoke-test prd`.
2. Check the alert's `deployment.environment`, `service.name`, and severity.
3. Check whether the alert is warning or critical before waking people.
4. Confirm the signal exists in Grafana and is not a no-data/query issue.
5. Tune thresholds only after the first checks show the alert is noisy.

No-data alerts may be noisy until normal traffic and worker telemetry baselines
exist. Review alert thresholds after 1-2 weeks of real telemetry.

## API Alert First Checks

1. Run the smoke test.
2. Check API `/health` separately from Grafana.
3. Inspect API error logs grouped by `trace_id`.
4. Check recent deploys.
5. Check database and Valkey reachability.

## Worker Alert First Checks

1. Run the smoke test.
2. Check the worker container and logs.
3. Check `runsheet_worker_heartbeat`.
4. Check failed/dropped job metrics by `topic`, `stream`, and `outbox_type`.
5. Check email, billing, Stripe, and Valkey dependency errors.

## Valkey Alert First Checks

1. Run the smoke test.
2. Check Valkey container health on the app VM.
3. Check stream length, pending count, and oldest pending age together.
4. Check worker reconnects and handler failures.
5. Check API publish failure logs.

## Infrastructure Alert First Checks

1. Run the smoke test.
2. Check app VM or monitoring VM disk usage.
3. Check Docker log/image growth.
4. Check Loki/Tempo/Prometheus retention before deleting data.
5. Snapshot the monitoring data disk before destructive maintenance.

## Grafana Unreachable

1. Check `monitoring.runsheet.events` through Cloudflare.
2. Check Cloudflare Access policy for the UI hostname.
3. Check monitoring VM health.
4. Check nginx on the monitoring VM.
5. Check the Grafana LGTM Docker Compose project and the Alloy gateway
   (`docker compose ps` in the `monitoring` stack directory).
6. Confirm Runsheet app health separately; Runsheet must keep running while
   Grafana is down.
7. Confirm raw `3000`, `3100`, `3200`, `9090`, `4317`, and `4318` are not
   public.

## Local Alloy Agent Down

1. Check `docker ps --filter name=runsheet-alloy` on the app VM.
2. Check the local Alloy agent logs (`docker logs runsheet-alloy`).
3. Check that the agent runs on `--network host` and receives app OTLP on
   `host.docker.internal:4318`.
4. Restart the agent: `systemctl restart runsheet-alloy`, or re-run
   `provision-server <env>` to reconcile it (Ansible `alloy` role, not a Kamal
   tool).
5. Confirm API and worker remain healthy; telemetry must not be on the runtime
   availability path.

## Host Gateway Failure

1. Inspect the rendered API and worker Kamal config.
2. Confirm `add-host: host.docker.internal:host-gateway` is present.
3. Inspect the running containers with `docker inspect` and check ExtraHosts.
4. Confirm app env still uses `http://host.docker.internal:4318`.
5. Do not change app containers to use `localhost:4318`.

## Raw Public Port Verification

1. From outside the monitoring VM, verify `3000`, `3100`, `3200`, `9090`,
   `4317`, and `4318` are not reachable on the monitoring hostname or origin IP.
2. On the monitoring VM, confirm the Grafana/Loki/Tempo/Prometheus/OTLP ports
   bind to loopback (or the Docker network) only.
3. Public traffic to the monitoring stack should be HTTPS `443` through nginx
   and Cloudflare.

## Service Name Verification

1. In Grafana, confirm backend service names are `api` and `worker`.
2. Confirm infra signals use `host`, `valkey`, and Alloy component metrics.
3. Confirm environment is represented with `deployment.environment=dev|prd`.
4. Do not accept service names that include project or environment prefixes.

## OTLP Ingestion Failing

1. Check the local Alloy agent health.
2. Check the local Alloy agent export queue and retry metrics.
3. Check `otel.runsheet.events` HTTPS routing.
4. Confirm Cloudflare Access is not enabled on `otel.runsheet.events`.
5. Check the Alloy gateway health.
6. Check Loki/Tempo/Prometheus ingest health.

## Worker Backlog

1. Check worker heartbeat.
2. Check stream length and consumer-group pending metrics.
3. Check oldest pending age.
4. Check handler failure logs.
5. Check Valkey availability.

## Monitoring Disk Pressure

1. Check data disk usage on `monitoring`.
2. Check Loki/Tempo/Prometheus retention settings.
3. Snapshot before destructive maintenance.
4. Resize persistent disk through Terraform/OpenTofu only after review.
5. To reset a corrupt store, stop the `monitoring` Docker Compose project and
   remove its named volumes (`docker compose down -v`) — this deletes all
   Loki/Tempo/Prometheus data on the monitoring VM; snapshot first.
