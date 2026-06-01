output "topic_names" {
  description = "Map of logical topic key => Pub/Sub topic short name (e.g. runsheet-email)."
  value       = { for k, t in google_pubsub_topic.this : k => t.name }
}

output "topic_ids" {
  description = "Map of logical topic key => full topic ID (projects/<project>/topics/<name>)."
  value       = { for k, t in google_pubsub_topic.this : k => t.id }
}
