# dev/network stack

Creates the dev VPC, a regional subnet, and Private Service Access so Cloud SQL can use a **private IP**. Uses the
[`network`](../../../modules/network) module.

- **Depends on** `dev/project-services` (needs `compute` + `servicenetworking` APIs). Ordering only.
- **No** Cloud NAT, Load Balancer, or Serverless VPC Access connector ([networking.md](../../../docs/networking.md) §3).
- The subnet is created now as the foundation for **later Cloud Run Direct VPC egress** — this phase does **not** create
  Cloud Run or wire egress.

## Inputs (from `env.hcl` + stack literals)

`project_id`, `region` come from `env.hcl`. Network/subnet/PSA names are flat `runsheet-<thing>` (e.g. `runsheet-vpc`) — no env, since dev/prd are separate projects.
Subnet CIDR `10.20.0.0/24` and PSA prefix `/16` are dev defaults — adjust if they collide with other ranges.

## Outputs (consumed by `dev/cloud-sql`, later `dev/cloud-run-*`)

`network_self_link` → Cloud SQL `private_network`; `psa_range_name` → Cloud SQL `allocated_ip_range`;
`subnet_self_link` → later Cloud Run Direct VPC egress.

```sh
cd infra/live/dev/network
terragrunt init && terragrunt apply
```
