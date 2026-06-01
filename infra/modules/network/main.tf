# Minimal environment VPC. Custom mode (no auto subnets) so ranges are explicit.
resource "google_compute_network" "this" {
  project                 = var.project_id
  name                    = var.network_name
  auto_create_subnetworks = false
  routing_mode            = var.routing_mode
}

# One regional subnet. Cloud SQL private IP does NOT use a subnet (it uses the PSA
# range below), but later Cloud Run Direct VPC egress does — created here as foundation.
resource "google_compute_subnetwork" "this" {
  project                  = var.project_id
  name                     = var.subnet_name
  region                   = var.region
  network                  = google_compute_network.this.id
  ip_cidr_range            = var.subnet_cidr
  private_ip_google_access = var.subnet_private_google_access
}

# Allocated IP range for Private Service Access. Google managed services (Cloud SQL)
# get private IPs from this range via the peering below.
resource "google_compute_global_address" "psa" {
  project       = var.project_id
  name          = var.psa_range_name
  purpose       = "VPC_PEERING"
  address_type  = "INTERNAL"
  prefix_length = var.psa_prefix_length
  address       = var.psa_address # null => GCP auto-allocates a non-overlapping range
  network       = google_compute_network.this.id
}

# Peering that lets Cloud SQL (servicenetworking) place a private IP in the PSA range.
# Must exist before a private-IP Cloud SQL instance is created (ordered by the live stacks).
resource "google_service_networking_connection" "this" {
  network                 = google_compute_network.this.id
  service                 = "servicenetworking.googleapis.com"
  reserved_peering_ranges = [google_compute_global_address.psa.name]
}
