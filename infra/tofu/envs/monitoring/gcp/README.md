# monitoring GCP root

Creates the GCP monitoring VM shape only. Do not run `tofu apply` from PR4.

Target:

- GCE `e2-standard-2`
- planned resize path: `e2-standard-4`, then `e2-standard-8`
- planned downtime during resize is acceptable
- static external IP
- persistent data disk for SigNoz/ClickHouse
- no Local SSD
- snapshot schedule for the data disk
- public HTTPS `443`
- SSH from `admin_cidrs`
- no public `8080`, `4317`, or `4318`

Manual prerequisites before any future apply:

- replace `gcp_project_id`
- enable the Compute Engine API and IAM API
- configure ADC or `GOOGLE_APPLICATION_CREDENTIALS`
- replace `admin_cidrs`
- confirm `data_disk_size_gb`

After a future approved apply, copy `monitoring_static_ip` into `../env.tfvars` as `monitoring_static_ip`, then plan the Cloudflare DNS stack.
