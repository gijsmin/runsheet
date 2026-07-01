output "record_ids" {
  description = "Map of logical record key => Cloudflare DNS record ID."
  value       = { for k, r in cloudflare_dns_record.this : k => r.id }
}
