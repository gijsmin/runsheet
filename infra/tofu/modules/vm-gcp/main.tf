locals {
  labels = merge(
    {
      project     = "runsheet"
      environment = var.environment
      role        = var.role
      managed_by  = "tofu"
    },
    var.labels,
  )

  # Derive the service account id and network tags from the VM name unless
  # explicitly overridden, so each root only has to set `name`.
  service_account_id = var.service_account_id != "" ? var.service_account_id : var.name
  network_tags       = length(var.network_tags) > 0 ? var.network_tags : [var.name]
}

resource "google_service_account" "this" {
  account_id   = local.service_account_id
  display_name = "${var.name} VM"
}

resource "google_compute_address" "this" {
  name   = "${var.name}-ip"
  region = var.region
  labels = local.labels
}

resource "google_compute_disk" "data" {
  name   = "${var.name}-data"
  type   = var.data_disk_type
  zone   = var.zone
  size   = var.data_disk_size_gb
  labels = local.labels

  lifecycle {
    prevent_destroy = true
  }
}

resource "google_compute_resource_policy" "data_snapshot" {
  count = var.enable_snapshot_schedule ? 1 : 0

  name   = "${var.name}-data-snapshot"
  region = var.region

  snapshot_schedule_policy {
    schedule {
      daily_schedule {
        days_in_cycle = 1
        start_time    = var.snapshot_start_time
      }
    }

    retention_policy {
      max_retention_days    = var.snapshot_retention_days
      on_source_disk_delete = "KEEP_AUTO_SNAPSHOTS"
    }

    snapshot_properties {
      labels = local.labels
    }
  }
}

resource "google_compute_disk_resource_policy_attachment" "data_snapshot" {
  count = var.enable_snapshot_schedule ? 1 : 0

  name = google_compute_resource_policy.data_snapshot[0].name
  disk = google_compute_disk.data.name
  zone = var.zone
}

resource "google_compute_firewall" "ssh" {
  name    = "${var.name}-ssh"
  network = var.network

  allow {
    protocol = "tcp"
    ports    = ["22"]
  }

  source_ranges = var.admin_cidrs
  target_tags   = local.network_tags
}

resource "google_compute_firewall" "https" {
  name    = "${var.name}-https"
  network = var.network

  allow {
    protocol = "tcp"
    ports    = ["443"]
  }

  source_ranges = var.https_cidrs
  target_tags   = local.network_tags
}

# Internal VPC ingest (opt-in): let same-VPC VMs bearing internal_ingest_source_tags reach
# internal_ingest_ports on this VM over the private network — e.g. app VMs shipping telemetry
# to the monitoring gateway on 4319 without a public/Cloudflare round-trip. Tag-scoped so it
# survives IP changes; empty source_tags = rule not created (dev/prd app hosts unaffected).
resource "google_compute_firewall" "internal_ingest" {
  count   = length(var.internal_ingest_source_tags) > 0 ? 1 : 0
  name    = "${var.name}-internal-ingest"
  network = var.network

  allow {
    protocol = "tcp"
    ports    = var.internal_ingest_ports
  }

  source_tags = var.internal_ingest_source_tags
  target_tags = local.network_tags
}

resource "google_compute_instance" "this" {
  name                      = var.name
  machine_type              = var.machine_type
  zone                      = var.zone
  allow_stopping_for_update = true
  deletion_protection       = var.deletion_protection
  labels                    = local.labels
  tags                      = local.network_tags

  boot_disk {
    auto_delete = false

    initialize_params {
      image  = var.boot_image
      size   = var.boot_disk_size_gb
      type   = var.boot_disk_type
      labels = local.labels
    }
  }

  attached_disk {
    source      = google_compute_disk.data.id
    device_name = var.data_disk_device_name != "" ? var.data_disk_device_name : null
    mode        = "READ_WRITE"
  }

  network_interface {
    network    = var.subnetwork == "" ? var.network : null
    subnetwork = var.subnetwork == "" ? null : var.subnetwork

    access_config {
      nat_ip = google_compute_address.this.address
    }
  }

  service_account {
    email  = google_service_account.this.email
    scopes = var.service_account_scopes
  }

  # The optional start/stop schedule is attached via
  # google_compute_resource_policy_attachment (see schedule.tf), not inline.
  lifecycle {
    ignore_changes = [resource_policies]
  }
}
