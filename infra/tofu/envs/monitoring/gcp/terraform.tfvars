# TODO: replace with the approved GCP project before planning with a real backend.
# Required APIs: Compute Engine API and IAM API.
# Auth is external: use ADC or GOOGLE_APPLICATION_CREDENTIALS. Do not commit credentials.
gcp_project_id = "TODO_REPLACE_WITH_GCP_PROJECT_ID"
gcp_region     = "europe-west4"
gcp_zone       = "europe-west4-a"

name         = "runsheet-monitoring"
environment  = "monitoring"
role         = "monitoring"
machine_type = "e2-standard-2"

network    = "default"
subnetwork = ""

admin_cidrs = ["CHANGE_ME/32"]

# Broad HTTPS matches the current public 443 style. Narrow to Cloudflare IP ranges later if approved.
https_cidrs = ["0.0.0.0/0"]

boot_disk_size_gb        = 80
data_disk_size_gb        = 200
enable_snapshot_schedule = true
snapshot_retention_days  = 14
