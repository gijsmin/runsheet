output "enabled_services" {
  description = "Sorted list of service APIs enabled by this module."
  value       = sort([for s in google_project_service.this : s.service])
}
