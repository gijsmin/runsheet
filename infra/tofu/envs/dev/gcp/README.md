# dev GCP app VM root

OpenTofu ownership of the dev application VM on GCP (project `ado-prd`).
**Author-only: do not apply until the migration below is approved.**

Resources (via `modules/vm-gcp`): instance `run-dev`, static IP `run-dev-ip`,
persistent data disk `run-dev-data`, firewall tag `run-dev`, service account
`run-dev`. Region `europe-west4`, zone `europe-west4-a`, `e2-standard-2`.

## Schedule

Dev auto-starts 09:00 and auto-stops 22:00 Europe/Amsterdam every day
(`enable_instance_schedule = true`). Outside that window the VM is stopped, so
`api.dev.runsheet.events` and any CI deploy to dev fail until it starts.

## Apply prerequisites

- Enable the Compute Engine API and IAM API in `ado-prd`.
- Provide GCP credentials via ADC or `GOOGLE_APPLICATION_CREDENTIALS` (never committed).
- A `default` VPC network exists (or set `subnetwork`).
- Replace `admin_cidrs` in `terraform.tfvars` with real admin networks.
- The Compute Engine system service account may need `roles/compute.instanceAdmin.v1`
  for the start/stop schedule (usually auto-granted on first schedule).

## Migration

This root recreates the old manually-created AWS dev VM on GCP. The old VM was
never imported into Terraform, so there is nothing to destroy here. Follow the dev
migration runbook in `infra/DEPLOY.md`: apply this root, provision and
deploy onto the new VM, switch DNS, smoke test, then delete the old AWS dev VM
manually. Do not `tofu apply` before that plan is approved.
