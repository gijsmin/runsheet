variable "name" {
  type        = string
  description = "Base name used for GCP resources."
}

variable "environment" {
  type        = string
  description = "Environment label for the VM."
}

variable "role" {
  type        = string
  description = "Role label for the VM."
}

variable "region" {
  type        = string
  description = "GCP region for regional resources."
}

variable "zone" {
  type        = string
  description = "GCP zone for zonal resources."
}

variable "machine_type" {
  type        = string
  description = "GCE machine type."
  default     = "e2-standard-2"
}

variable "network" {
  type        = string
  description = "VPC network name or self-link."
  default     = "default"
}

variable "subnetwork" {
  type        = string
  description = "Optional subnetwork name or self-link. Empty uses var.network."
  default     = ""
}

variable "network_tags" {
  type        = list(string)
  description = "Network tags attached to the instance and targeted by firewall rules. Empty derives [name]."
  default     = []
}

variable "admin_cidrs" {
  type        = list(string)
  description = "CIDR blocks allowed to SSH to the VM."
}

variable "https_cidrs" {
  type        = list(string)
  description = "CIDR blocks allowed to reach HTTPS on the VM."
  default     = ["0.0.0.0/0"]
}

variable "boot_image" {
  type        = string
  description = "Boot disk image."
  default     = "ubuntu-os-cloud/ubuntu-2404-lts-amd64"
}

variable "boot_disk_size_gb" {
  type        = number
  description = "Boot disk size in GiB."
  default     = 80
}

variable "boot_disk_type" {
  type        = string
  description = "Boot disk type."
  default     = "pd-balanced"
}

variable "data_disk_size_gb" {
  type        = number
  description = "Persistent data disk size in GiB."
  default     = 200
}

variable "data_disk_type" {
  type        = string
  description = "Persistent data disk type."
  default     = "pd-balanced"
}

variable "data_disk_device_name" {
  type        = string
  description = "Stable attachment device name → /dev/disk/by-id/google-<name> on the VM. Empty = GCP default (persistent-disk-N); set it when a role mounts the disk by a fixed by-id path (e.g. the monitoring data disk)."
  default     = ""
}

variable "internal_ingest_source_tags" {
  type        = list(string)
  description = "Network tags of same-VPC VMs allowed to reach internal_ingest_ports on this VM over the private network (e.g. app VMs → monitoring gateway). Empty = no internal-ingest firewall rule."
  default     = []
}

variable "internal_ingest_ports" {
  type        = list(string)
  description = "TCP ports opened to internal_ingest_source_tags when that list is non-empty."
  default     = ["4319"]
}

variable "deletion_protection" {
  type        = bool
  description = "Enable GCE deletion protection on the instance."
  default     = true
}

variable "service_account_id" {
  type        = string
  description = "Service account ID for the VM. Empty derives from name."
  default     = ""
}

variable "service_account_scopes" {
  type        = list(string)
  description = "OAuth scopes for the VM service account."
  default     = ["https://www.googleapis.com/auth/cloud-platform"]
}

variable "enable_snapshot_schedule" {
  type        = bool
  description = "Attach a snapshot schedule to the persistent data disk."
  default     = true
}

variable "snapshot_start_time" {
  type        = string
  description = "UTC start time for daily snapshots."
  default     = "03:00"
}

variable "snapshot_retention_days" {
  type        = number
  description = "Days to retain automatic data disk snapshots."
  default     = 14
}

variable "labels" {
  type        = map(string)
  description = "Extra GCP labels."
  default     = {}
}

variable "enable_instance_schedule" {
  type        = bool
  description = "Attach the daily 09:00-22:00 Europe/Amsterdam start/stop schedule (dev only)."
  default     = false
}
