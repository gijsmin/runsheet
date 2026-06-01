# Topics + optional publisher IAM. PUSH subscriptions live in the separate
# pubsub-subscriptions module (they need the worker URL); run.invoker for Pub/Sub push is
# granted on the worker service by the cloud-run-worker stack.
resource "google_pubsub_topic" "this" {
  for_each = var.topics

  project = var.project_id
  name    = "${var.name_prefix}${each.key}"
  labels  = merge(var.labels, each.value.labels)
}

# Publisher IAM, granted on every topic. The api-runtime SA is the sole publisher (it
# publishes domain events through @runsheet/pubsub).
resource "google_pubsub_topic_iam_member" "publishers" {
  for_each = {
    for pair in setproduct(keys(var.topics), var.publisher_members) :
    "${pair[0]}::${pair[1]}" => { topic = pair[0], member = pair[1] }
  }

  project = var.project_id
  topic   = google_pubsub_topic.this[each.value.topic].name
  role    = "roles/pubsub.publisher"
  member  = each.value.member
}
