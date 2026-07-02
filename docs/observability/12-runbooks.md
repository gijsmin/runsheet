# Runbooks

[Assumption] These are target runbook outlines. They are not executable until
the SigNoz VM and collectors exist.

## SigNoz UI Unreachable

1. Check `monitoring.runsheet.events` through Cloudflare.
2. Check Cloudflare Access policy for the UI hostname.
3. Check monitoring VM health.
4. Check reverse proxy and SigNoz containers.
5. Confirm raw `8080`, `4317`, and `4318` are not public.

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
