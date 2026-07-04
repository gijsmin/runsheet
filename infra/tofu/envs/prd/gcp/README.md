# prd GCP app VM root (prd1 → prd)

OpenTofu ownership of the production application VM on GCP (project `ado-prd`).
**Approval-gated: do not apply until dev is migrated and validated on GCP, and the
production cutover is approved.**

Resources (via `modules/vm-gcp`): instance `run-prd`, static IP `run-prd-ip`,
persistent data disk `run-prd-data`, firewall tag `run-prd`, service account
`run-prd`. Region `europe-west4`, zone `europe-west4-a`, `e2-standard-2`,
**always on** (no start/stop schedule).

Telemetry `host.name` for this VM is `prd` (the old `prd1` naming is retired).

## Apply prerequisites

- Dev GCP migration succeeded (see `infra/DEPLOY.md`).
- Enable the Compute Engine API and IAM API in `ado-prd`.
- Provide GCP credentials via ADC or `GOOGLE_APPLICATION_CREDENTIALS` (never committed).
- A `default` VPC network exists (or set `subnetwork`).
- Replace `admin_cidrs` in `terraform.tfvars` with real admin networks.

## Rollout

Production rollout is a separate action after dev proves out: apply this root,
provision and deploy onto `run-prd`, cut `api.runsheet.events` DNS to `run-prd-ip`,
smoke test, then deprecate the old AWS production intent. Do not `tofu apply`
before the production cutover plan is approved.

`prd2` (future standby / manual failover, likely GCP `europe-west4-b`) is not
created here.
