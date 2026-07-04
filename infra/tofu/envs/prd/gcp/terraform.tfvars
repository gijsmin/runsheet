# One GCP project holds all Runsheet VMs. See infra/adr/0018-gcp-vm-consolidation.md.
# Required APIs in ado-prd: Compute Engine API and IAM API.
# Auth is external: use ADC or GOOGLE_APPLICATION_CREDENTIALS. Do not commit credentials.
gcp_project_id = "ado-prd"
gcp_region     = "europe-west4"
gcp_zone       = "europe-west4-a"

# Replace with real admin networks before apply. The module rejects 0.0.0.0/0 for SSH.
admin_cidrs = ["31.20.91.19/32"]
