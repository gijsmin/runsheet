# One GCP project holds all Runsheet VMs. See infra/adr/0018-gcp-vm-consolidation.md.
# Required APIs in ado-prd: Compute Engine API and IAM API.
# Auth is external: use ADC or GOOGLE_APPLICATION_CREDENTIALS. Do not commit credentials.
gcp_project_id = "ado-prd"
gcp_region     = "europe-west4"
gcp_zone       = "europe-west4-b"

cloudflare_account_id = "1bfee1daa398cd0d6f9a8f09ed4e4de5"
cloudflare_zone_id    = "9a07eb4d90a7e5ae6f87f5ce5a8f1409"
domain                = "runsheet.events"

name         = "run-monitoring"
environment  = "monitoring"
role         = "monitoring"
machine_type = "e2-standard-2"

network    = "default"
subnetwork = ""

admin_cidrs = ["31.20.91.19/32"]

# Broad HTTPS matches the current public 443 style. Narrow to Cloudflare IP ranges later if approved.
https_cidrs = ["0.0.0.0/0"]

boot_disk_size_gb        = 80
data_disk_size_gb        = 100
enable_snapshot_schedule = true
snapshot_retention_days  = 14
