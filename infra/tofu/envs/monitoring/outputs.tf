output "monitoring_static_ip" {
  value       = module.monitoring.static_ip
  description = "Static external IP for the monitoring VM and Cloudflare records."
}

output "instance_name" {
  value       = module.monitoring.instance_name
  description = "Monitoring GCE instance name."
}

output "data_disk_name" {
  value       = module.monitoring.data_disk_name
  description = "Monitoring persistent data disk name."
}

output "data_disk_id" {
  value       = module.monitoring.data_disk_id
  description = "Monitoring persistent data disk ID."
}

output "ui_hostname" {
  value       = local.ui_hostname
  description = "Grafana UI hostname."
}

output "ingestion_hostname" {
  value       = local.ingestion_hostname
  description = "OTLP ingestion hostname."
}
