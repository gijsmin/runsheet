# SigNoz Deployment

[Rec] SigNoz runs on a dedicated GCP `e2-standard-2` VM named
`monitoring`. This is a narrow exception to the AWS app VM topology while GCP
credits are useful.

[Assumption] The VM is managed by Terraform/OpenTofu in a later PR. PR1 does
not create the VM, reserve an IP, create DNS, or deploy SigNoz.

## Target VM Shape

- GCP machine type: `e2-standard-2`.
- Static external IP.
- Persistent data disk for SigNoz and ClickHouse data.
- No Local SSD.
- Resize path: larger `e2-standard-*` shape via Terraform/OpenTofu if needed.
- Resize downtime is acceptable during the credit phase.

## Network

- Public HTTPS 443 only.
- `monitoring.runsheet.events` routes to the SigNoz UI.
- `otel.runsheet.events` routes to OTLP HTTP ingestion.
- Raw public `8080`, `4317`, and `4318` are not allowed.

## Cloudflare Access

[Rec] Cloudflare Access protects `monitoring.runsheet.events` only. It must not
protect `otel.runsheet.events`, because ingestion is machine-to-machine and may
later include browser-safe telemetry.

## Dependency Rule

[Rec] Runsheet apps must keep starting and serving if SigNoz is down. Telemetry
export is best-effort and buffered through local collectors.
