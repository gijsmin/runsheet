output "subscription_ids" {
  description = "Map of subscription key => full subscription ID (projects/<project>/subscriptions/<name>)."
  value       = { for k, s in google_pubsub_subscription.push : k => s.id }
}

output "subscription_names" {
  description = "Map of subscription key => subscription short name."
  value       = { for k, s in google_pubsub_subscription.push : k => s.name }
}
