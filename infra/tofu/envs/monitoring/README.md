# monitoring root

Single OpenTofu stack for the future monitoring deployment. Do not run `tofu apply` from PR4.

This root manages one logical deployment:

- GCP `e2-standard-2` monitoring VM
- static external IP
- persistent data disk for the Grafana LGTM stack (Loki/Tempo/Prometheus TSDB, Grafana)
- snapshot schedule for the data disk
- GCP firewall for SSH and HTTPS
- Cloudflare DNS for `monitoring.runsheet.events` and `otel.runsheet.events`
- Cloudflare Access for `monitoring.runsheet.events` only

The Cloudflare DNS records consume the GCP static IP directly from the VM module output. There is no manual IP copy step and no placeholder DNS record.

Target VM notes:

- planned resize path: `e2-standard-4`, then `e2-standard-8`
- planned downtime during resize is acceptable
- no Local SSD
- public HTTPS `443`
- SSH from `admin_cidrs`
- no public `8080`, `4317`, or `4318`

Manual prerequisites before any future apply:

- replace `gcp_project_id`
- enable the Compute Engine API and IAM API
- configure ADC or `GOOGLE_APPLICATION_CREDENTIALS`
- replace `admin_cidrs`
- confirm `data_disk_size_gb`
