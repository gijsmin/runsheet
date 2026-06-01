output "network_name" {
  description = "VPC network name."
  value       = google_compute_network.this.name
}

output "network_id" {
  description = "VPC network ID (projects/<p>/global/networks/<name>)."
  value       = google_compute_network.this.id
}

output "network_self_link" {
  description = "VPC network self link. Pass to Cloud SQL `private_network` and later Cloud Run Direct VPC egress."
  value       = google_compute_network.this.self_link
}

output "subnet_name" {
  description = "Regional subnet name (for later Cloud Run Direct VPC egress)."
  value       = google_compute_subnetwork.this.name
}

output "subnet_id" {
  description = "Regional subnet ID."
  value       = google_compute_subnetwork.this.id
}

output "subnet_self_link" {
  description = "Regional subnet self link (for later Cloud Run Direct VPC egress)."
  value       = google_compute_subnetwork.this.self_link
}

output "psa_range_name" {
  description = "PSA allocated range name. Pass to Cloud SQL `allocated_ip_range`."
  value       = google_compute_global_address.psa.name
}

output "psa_address" {
  description = "Start address of the PSA allocated range (computed if auto-allocated)."
  value       = google_compute_global_address.psa.address
}

output "psa_prefix_length" {
  description = "Prefix length of the PSA allocated range."
  value       = google_compute_global_address.psa.prefix_length
}

output "service_networking_connection_peering" {
  description = "Name of the VPC peering created for service networking."
  value       = google_service_networking_connection.this.peering
}

output "service_networking_connection_id" {
  description = "ID of the service networking connection."
  value       = google_service_networking_connection.this.id
}
