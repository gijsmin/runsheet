output "static_ip" {
  value       = module.vm.static_ip
  description = "Static external IP for the prd app VM (set as DNS + Ansible host at cutover)."
}
