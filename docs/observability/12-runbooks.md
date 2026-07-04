# Runbooks

[Assumption] These checks become executable after the SigNoz VM, gateway
collector, local collectors, DNS, and app env wiring are deployed.

## Post-Deploy Smoke Test

1. Run `infra/scripts/observability-smoke-test dev` or
   `infra/scripts/observability-smoke-test prd`.
2. Use `--send-span` only when `RUNSHEET_OTEL_SERVER_TOKEN` is already present
   in the shell.
3. Confirm the script reports:
   - local collector running;
   - `127.0.0.1:4318` listener;
   - `172.17.0.1:4318` listener when the bridge exists;
   - API and worker endpoint set to `http://host.docker.internal:4318`;
   - `otel.runsheet.events` TLS and unauthenticated `401` for OTLP.

## Missing Telemetry

1. Run the smoke test for the affected environment.
2. Check API and worker container env for
   `OTEL_EXPORTER_OTLP_ENDPOINT=http://host.docker.internal:4318`.
3. Check API and worker container ExtraHosts for `host.docker.internal`.
4. Check local collector logs on the app VM.
5. Check local collector export queue, retry, and dropped-data metrics.
6. Check `otel.runsheet.events` HTTPS routing.
7. Confirm Cloudflare Access is not enabled on `otel.runsheet.events`.
8. Check gateway collector logs and SigNoz ingest health.
9. In SigNoz, filter by `service.namespace=runsheet`,
   `deployment.environment=dev|prd`, and `service.name=api|worker`.

## Alert Triage

1. Run `infra/scripts/observability-smoke-test dev` or
   `infra/scripts/observability-smoke-test prd`.
2. Check the alert's `deployment.environment`, `service.name`, and severity.
3. Check whether the alert is warning or critical before waking people.
4. Confirm the signal exists in SigNoz and is not a no-data/query issue.
5. Tune thresholds only after the first checks show the alert is noisy.

No-data alerts may be noisy until normal traffic and worker telemetry baselines
exist. Review alert thresholds after 1-2 weeks of real telemetry.

## API Alert First Checks

1. Run the smoke test.
2. Check API `/health` separately from SigNoz.
3. Inspect API error logs grouped by `trace_id`.
4. Check recent deploys.
5. Check database and Valkey reachability.

## Worker Alert First Checks

1. Run the smoke test.
2. Check the worker container and logs.
3. Check `runsheet.worker.heartbeat`.
4. Check failed/dropped job metrics by `topic`, `stream`, and `outbox.type`.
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
4. Check SigNoz/ClickHouse retention before deleting data.
5. Snapshot the monitoring data disk before destructive maintenance.

## SigNoz UI Unreachable

1. Check `monitoring.runsheet.events` through Cloudflare.
2. Check Cloudflare Access policy for the UI hostname.
3. Check monitoring VM health.
4. Check nginx on the monitoring VM.
5. Check SigNoz Foundry containers and gateway collector.
6. Confirm Runsheet app health separately; Runsheet must keep running while
   SigNoz is down.
7. Confirm raw `8080`, `4317`, and `4318` are not public.

## Local Collector Down

1. Check `docker ps --filter name=runsheet-otel-collector` on the app VM.
2. Check local collector logs.
3. Check that only `127.0.0.1:4318` and the Docker bridge listener are bound.
4. Restart the collector: `systemctl restart runsheet-otel-collector`, or re-run
   `provision-server <env>` to reconcile it (Ansible role, not a Kamal tool).
5. Confirm API and worker remain healthy; telemetry must not be on the runtime
   availability path.

## Host Gateway Failure

1. Inspect the rendered API and worker Kamal config.
2. Confirm `add-host: host.docker.internal:host-gateway` is present.
3. Inspect the running containers with `docker inspect` and check ExtraHosts.
4. Confirm app env still uses `http://host.docker.internal:4318`.
5. Do not change app containers to use `localhost:4318`.

## Raw Public Port Verification

1. From outside the monitoring VM, verify `8080`, `4317`, and `4318` are not
   reachable on the monitoring hostname or origin IP.
2. On the monitoring VM, confirm raw SigNoz UI/OTLP ports bind to loopback only.
3. Public SigNoz-facing traffic should be HTTPS `443` through nginx and
   Cloudflare.

## Service Name Verification

1. In SigNoz, confirm backend service names are `api` and `worker`.
2. Confirm infra services use `postgres`, `valkey`, `collector`, and `host`.
3. Confirm environment is represented with `deployment.environment=dev|prd`.
4. Do not accept service names that include project or environment prefixes.

## OTLP Ingestion Failing

1. Check app local collector health.
2. Check local collector export queue and retry metrics.
3. Check `otel.runsheet.events` HTTPS routing.
4. Confirm Cloudflare Access is not enabled on `otel.runsheet.events`.
5. Check gateway collector health.
6. Check SigNoz ingest health.

## Worker Backlog

1. Check worker heartbeat.
2. Check stream length and consumer-group pending metrics.
3. Check oldest pending age.
4. Check handler failure logs.
5. Check Valkey availability.

## SigNoz Disk Pressure

1. Check data disk usage on `monitoring`.
2. Check ClickHouse/SigNoz retention settings.
3. Snapshot before destructive maintenance.
4. Resize persistent disk through Terraform/OpenTofu only after review.
