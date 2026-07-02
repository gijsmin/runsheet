output "instance_name" {
  value       = google_compute_instance.this.name
  description = "GCE instance name."
}

output "instance_id" {
  value       = google_compute_instance.this.id
  description = "GCE instance ID."
}

output "static_ip" {
  value       = google_compute_address.this.address
  description = "Static external IPv4 address."
}

output "address_name" {
  value       = google_compute_address.this.name
  description = "Static address resource name."
}

output "data_disk_name" {
  value       = google_compute_disk.data.name
  description = "Persistent data disk name."
}

output "data_disk_id" {
  value       = google_compute_disk.data.id
  description = "Persistent data disk ID."
}

output "service_account_email" {
  value       = google_service_account.this.email
  description = "VM service account email."
}
