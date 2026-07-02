output "monitoring_static_ip" {
  value       = module.monitoring.static_ip
  description = "Static external IP to pass into the monitoring Cloudflare DNS stack."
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
  value       = "monitoring.runsheet.events"
  description = "SigNoz UI hostname."
}

output "ingestion_hostname" {
  value       = "otel.runsheet.events"
  description = "OTLP ingestion hostname."
}
