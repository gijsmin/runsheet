# Optional daily start/stop schedule (dev only). Native GCP instance schedule
# resource policy, attached via a dedicated attachment resource so the instance
# resource stays free of resource_policies churn (see the ignore_changes in main.tf).
resource "google_compute_resource_policy" "schedule" {
  count = var.enable_instance_schedule ? 1 : 0

  name   = "${var.name}-schedule"
  region = var.region

  instance_schedule_policy {
    vm_start_schedule {
      schedule = "0 9 * * *"
    }

    vm_stop_schedule {
      schedule = "0 22 * * *"
    }

    time_zone = "Europe/Amsterdam"
  }
}

resource "google_compute_resource_policy_attachment" "schedule" {
  count = var.enable_instance_schedule ? 1 : 0

  name     = google_compute_resource_policy.schedule[0].name
  instance = google_compute_instance.this.name
  zone     = var.zone
}
