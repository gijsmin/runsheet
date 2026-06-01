# Module: network

A minimal environment VPC plus **Private Service Access (PSA)** so Cloud SQL can run on a **private IP**. Follows
[networking.md](../../docs/networking.md) §3: no Cloud NAT, no Load Balancer, no Serverless VPC Access connector.

Creates:

- `google_compute_network` — custom-mode VPC (no auto subnets).
- `google_compute_subnetwork` — one regional subnet. **Cloud SQL private IP does not use a subnet** (it uses the PSA
  range); the subnet is created as foundation for **later Cloud Run Direct VPC egress**.
- `google_compute_global_address` (`purpose = VPC_PEERING`) — the allocated IP range Google managed services draw from.
- `google_service_networking_connection` — the peering that gives Cloud SQL a private IP from the PSA range. Must exist
  **before** a private-IP Cloud SQL instance (the `dev/cloud-sql` stack depends on this stack).

Explicitly **not** here: Cloud NAT, Load Balancer, Serverless VPC Access connector, firewall rules for app traffic
(add as needed in later phases), and any Cloud Run / Cloud SQL resources.

## Usage

```hcl
module "network" {
  source = "../modules/network"

  project_id   = "runsheet-dev" # example placeholder
  region       = "europe-west4"
  network_name = "runsheet-vpc"
  subnet_name  = "runsheet-subnet"
}
```

## Inputs

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `project_id` | string | — | Owning project. |
| `region` | string | `europe-west4` | Subnet region. |
| `network_name` | string | — | VPC name. |
| `routing_mode` | string | `REGIONAL` | VPC routing mode. |
| `subnet_name` | string | — | Regional subnet name (for later Cloud Run). |
| `subnet_cidr` | string | `10.20.0.0/24` | Subnet primary CIDR. |
| `subnet_private_google_access` | bool | `true` | Private Google API access from the subnet. |
| `psa_range_name` | string | `google-managed-services` | PSA allocated range name. |
| `psa_prefix_length` | number | `16` | PSA range size. |
| `psa_address` | string | `null` | Explicit PSA start address; null = auto-allocate. |

## Outputs

| Name | Description |
| --- | --- |
| `network_name` / `network_id` / `network_self_link` | VPC identifiers (self link → Cloud SQL `private_network`, later Cloud Run). |
| `subnet_name` / `subnet_id` / `subnet_self_link` | Subnet identifiers (later Cloud Run Direct VPC egress). |
| `psa_range_name` / `psa_address` / `psa_prefix_length` | PSA range (name → Cloud SQL `allocated_ip_range`). |
| `service_networking_connection_peering` / `_id` | The service networking peering. |

> **Teardown note:** destroying a `google_service_networking_connection` can be finicky (the peering may need manual
> cleanup). Fine for disposable dev; revisit deletion handling before prd.
