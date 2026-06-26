variable "project_id" {
  type        = string
  description = "GCP project (dev or prd runtime project) that owns the Cloud Run service."
}

variable "region" {
  type        = string
  description = "Region for the service."
  default     = "europe-west4"
}

variable "service_name" {
  type        = string
  description = "Cloud Run service name (e.g. dev-api, prd-worker)."
}

variable "image" {
  type        = string
  description = "Image to deploy, pinned BY DIGEST (…/<service>@sha256:<digest>). No default and never `latest`: every deploy passes an explicit digest via TF_VAR_image (ADR 0006), so Terraform owns the revision and a re-apply never silently rolls the image."

  validation {
    condition     = can(regex("@sha256:[0-9a-f]{64}$", var.image))
    error_message = "image must be pinned by digest (…@sha256:<64 hex chars>), not a tag."
  }
}

variable "runtime_service_account_email" {
  type        = string
  description = "Email of the runtime service account the revision runs as (e.g. api-runtime@<project>.iam.gserviceaccount.com)."
}

variable "ingress" {
  type        = string
  description = "Ingress setting: INGRESS_TRAFFIC_ALL (api, and worker for Pub/Sub push) or INGRESS_TRAFFIC_INTERNAL_ONLY."
  default     = "INGRESS_TRAFFIC_ALL"

  validation {
    condition     = contains(["INGRESS_TRAFFIC_ALL", "INGRESS_TRAFFIC_INTERNAL_ONLY", "INGRESS_TRAFFIC_INTERNAL_LOAD_BALANCER"], var.ingress)
    error_message = "ingress must be INGRESS_TRAFFIC_ALL, INGRESS_TRAFFIC_INTERNAL_ONLY, or INGRESS_TRAFFIC_INTERNAL_LOAD_BALANCER."
  }
}

variable "allow_unauthenticated" {
  type        = bool
  description = "Grant roles/run.invoker to allUsers (public). True for the api; false for the worker (invoked only by the pubsub-push SA)."
  default     = false
}

variable "invoker_members" {
  type        = list(string)
  description = "Extra IAM members granted roles/run.invoker, e.g. [\"serviceAccount:pubsub-push@<project>.iam.gserviceaccount.com\"] for the worker's Pub/Sub push."
  default     = []
}

variable "min_instances" {
  type        = number
  description = "Minimum instances. 0 = scale to zero. NOTE: cpu_idle = false (CPU always allocated) requires min_instances >= 1."
}

variable "max_instances" {
  type        = number
  description = "Maximum instances."
}

variable "cpu" {
  type        = string
  description = "vCPU limit per instance (e.g. \"1\")."
  default     = "1"
}

variable "memory" {
  type        = string
  description = "Memory limit per instance (e.g. \"512Mi\")."
  default     = "512Mi"
}

variable "concurrency" {
  type        = number
  description = "Max concurrent requests per instance."
  default     = 80
}

variable "cpu_idle" {
  type        = bool
  description = "true = CPU throttled when idle (request-driven, e.g. api). false = CPU always allocated (background loops, e.g. the interim worker) and REQUIRES min_instances >= 1."
  default     = true
}

variable "container_port" {
  type        = number
  description = "Port the container listens on; Cloud Run routes ingress here and injects $PORT."
  default     = 8080
}

variable "vpc_network" {
  type        = string
  description = "VPC network self link for Direct VPC egress (network stack's network_self_link)."
}

variable "vpc_subnetwork" {
  type        = string
  description = "Regional subnet self link for Direct VPC egress (network stack's subnet_self_link)."
}

variable "env" {
  type        = map(string)
  description = "Plain (non-secret) environment variables: ENV_NAME => value."
  default     = {}
}

variable "secret_env" {
  type        = map(string)
  description = "Secret-backed environment variables: ENV_NAME => Secret Manager secret id (same project), mounted at version \"latest\". The runtime SA must have secretAccessor on each."
  default     = {}
}

variable "startup_path" {
  type        = string
  description = "HTTP path for the startup probe (kept DB-independent). Null = use a TCP check on probe_port instead (e.g. the worker's push server, which exposes no GET route)."
  default     = "/health"
}

variable "liveness_path" {
  type        = string
  description = "HTTP path for the liveness probe (kept DB-independent). Null = no liveness probe (rely on startup + the runtime, e.g. the worker)."
  default     = "/health"
}

variable "probe_port" {
  type        = number
  description = "Port for startup/liveness probes. Null = use container_port."
  default     = null
}

variable "deletion_protection" {
  type        = bool
  description = "Protect the service from deletion. Dev default false; set true for prd."
  default     = false
}

variable "revision_annotations" {
  type        = map(string)
  description = "Annotations set on the Cloud Run revision TEMPLATE (not the service). Changing a value forces a NEW revision with the SAME image — used to roll a revision after a secret-only sync (secret_env mounts version \"latest\", which does not roll on its own). Keys must NOT use the run.googleapis.com / cloud.googleapis.com / *.knative.dev namespaces (Cloud Run v2 rejects them); use a custom namespace, e.g. { \"runsheet.events/secrets-revision\" = \"<id>\" }. Default empty so ordinary applies don't churn revisions; CI supplies values (see infra/scripts/roll-cloud-run.sh)."
  default     = {}
}
