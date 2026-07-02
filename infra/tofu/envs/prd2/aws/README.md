# prd2 AWS VM root

This root prepares `prd2` only. It must not create resources by default.

Current state:

- `enable_prd2 = false`
- no VM is created
- no worker runs here
- not an active Kamal deployment target

Future role:

- standby app VM
- future Postgres replica
- manual failover target
- no active worker initially

The placeholder IDs in `terraform.tfvars` are non-secret and unused while disabled. Replace them only after the `prd2` creation, replication, validation, and failover plan is approved.
