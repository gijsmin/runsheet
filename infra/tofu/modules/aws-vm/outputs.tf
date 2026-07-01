output "instance_id" {
  value       = aws_instance.this.id
  description = "EC2 instance ID."
}

output "security_group_id" {
  value       = aws_security_group.this.id
  description = "Host security group ID."
}

output "public_ip" {
  value       = var.enable_elastic_ip ? aws_eip_association.this[0].public_ip : aws_instance.this.public_ip
  description = "Current public IP. For imported instances this remains the existing public address unless EIP association is explicitly enabled."
}

output "ssh_user" {
  value       = var.ssh_user
  description = "Bootstrap SSH user for Ansible before the deploy user exists."
}

output "environment" {
  value       = var.environment
  description = "Environment name."
}

output "hostname" {
  value       = ""
  description = "DNS hostname is managed by Cloudflare roots; left empty unless a future root wires it explicitly."
}
