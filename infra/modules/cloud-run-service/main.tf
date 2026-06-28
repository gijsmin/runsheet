# One Cloud Run (v2) service — used for BOTH `api` and `worker`. Their differences
# (ingress, scaling, ports, env/secrets, auth) are all inputs, so the two services share
# one module (cloud-run.md). Modules carry no provider block; the google provider is
# generated per-stack by live/root.hcl.
#
# Image is ALWAYS passed by digest via TF_VAR_image (ADR 0006). There is no default and
# no `lifecycle` ignore on `image`, so Terraform is the single source of truth for the
# deployed revision and a re-apply can never silently roll the image back.
resource "google_cloud_run_v2_service" "this" {
  project  = var.project_id
  name     = var.service_name
  location = var.region
  ingress  = var.ingress

  # Disposable in dev; stacks set true for prd.
  deletion_protection = var.deletion_protection

  template {
    service_account                  = var.runtime_service_account_email
    max_instance_request_concurrency = var.concurrency

    # Revision-roll trigger: a changed value here mints a NEW revision with the SAME image (used
    # by sync-secrets so a secret-only change takes effect — secret_env mounts "latest"). Custom
    # namespace only; run.googleapis.com/* etc. are rejected by Cloud Run v2. Empty by default
    # (var.revision_annotations) so ordinary applies don't churn revisions.
    annotations = var.revision_annotations

    scaling {
      min_instance_count = var.min_instances
      max_instance_count = var.max_instances
    }

    # Direct VPC egress (NOT a Serverless VPC Access connector): only private-IP traffic
    # (Cloud SQL) goes through the VPC; public egress (Stripe/Resend/R2) routes normally.
    vpc_access {
      network_interfaces {
        # Cloud Run v2 rejects the full compute self_link (https://.../compute/v1/...) and wants the
        # short resource path projects/<p>/global/networks/<n>. The network stack outputs self_links,
        # so strip the API prefix here.
        network    = replace(var.vpc_network, "https://www.googleapis.com/compute/v1/", "")
        subnetwork = replace(var.vpc_subnetwork, "https://www.googleapis.com/compute/v1/", "")
      }
      egress = "PRIVATE_RANGES_ONLY"
    }

    containers {
      image = var.image

      ports {
        container_port = var.container_port
      }

      resources {
        limits = {
          cpu    = var.cpu
          memory = var.memory
        }
        # cpu_idle = false (CPU always allocated) requires min_instance_count >= 1.
        cpu_idle = var.cpu_idle
      }

      # Plain (non-secret) configuration.
      dynamic "env" {
        for_each = var.env
        content {
          name  = env.key
          value = env.value
        }
      }

      # Secret-backed env: ENV_NAME => Secret Manager secret id (same project), latest version.
      dynamic "env" {
        for_each = var.secret_env
        content {
          name = env.key
          value_source {
            secret_key_ref {
              secret  = env.value
              version = "latest"
            }
          }
        }
      }

      # Startup + liveness kept DB-independent (a transient DB blip must not kill healthy
      # instances). A null probe path uses a TCP check instead — e.g. the worker's Pub/Sub
      # push server exposes no GET route, so it is checked by TCP on its port.
      startup_probe {
        dynamic "http_get" {
          for_each = var.startup_path == null ? [] : [1]
          content {
            path = var.startup_path
            port = coalesce(var.probe_port, var.container_port)
          }
        }
        dynamic "tcp_socket" {
          for_each = var.startup_path == null ? [1] : []
          content {
            port = coalesce(var.probe_port, var.container_port)
          }
        }
      }

      # Liveness omitted entirely when liveness_path is null (rely on startup + the runtime).
      dynamic "liveness_probe" {
        for_each = var.liveness_path == null ? [] : [1]
        content {
          http_get {
            path = var.liveness_path
            port = coalesce(var.probe_port, var.container_port)
          }
        }
      }
    }
  }

  # Always route 100% of traffic to the newest ready revision.
  traffic {
    type    = "TRAFFIC_TARGET_ALLOCATION_TYPE_LATEST"
    percent = 100
  }
}

# Public access (api): unauthenticated invoker. Not created for the worker.
resource "google_cloud_run_v2_service_iam_member" "public" {
  count = var.allow_unauthenticated ? 1 : 0

  project  = var.project_id
  location = google_cloud_run_v2_service.this.location
  name     = google_cloud_run_v2_service.this.name
  role     = "roles/run.invoker"
  member   = "allUsers"
}

# Explicit invokers (worker: the pubsub-push SA, which Pub/Sub uses for OIDC push).
resource "google_cloud_run_v2_service_iam_member" "invokers" {
  for_each = toset(var.invoker_members)

  project  = var.project_id
  location = google_cloud_run_v2_service.this.location
  name     = google_cloud_run_v2_service.this.name
  role     = "roles/run.invoker"
  member   = each.value
}
