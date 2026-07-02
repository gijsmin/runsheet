output "enabled" {
  value       = var.enable_prd2
  description = "Whether the prd2 VM is enabled."
}

output "instance_id" {
  value       = try(module.vm[0].instance_id, null)
  description = "prd2 EC2 instance ID when enabled."
}

output "public_ip" {
  value       = try(module.vm[0].public_ip, null)
  description = "prd2 public IP when enabled."
}

output "hostname" {
  value       = "prd2"
  description = "Future host.name value."
}
