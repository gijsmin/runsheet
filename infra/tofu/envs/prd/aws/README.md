# prd AWS VM root

This root defines the production EC2 VM shape. Production provisioning and imports are manual and approval-gated.

This root remains the active production state path for now. Do not rename it to `prd1` in-place.

A future `prd` -> `prd1` rename needs an explicit migration plan:

- keep the current backend key safe,
- add reviewed `moved` blocks or run reviewed `tofu state mv` commands,
- update backend keys only after the state move is validated,
- keep Kamal targets unchanged until the infrastructure migration is complete.

Do not apply this root until:

- the production VM/EIP plan is approved,
- real AWS IDs and admin CIDRs are filled in,
- the production GitHub Environment approval flow is configured,
- rollback and DNS cutover steps are documented for the specific change.

Use `enable_elastic_ip = false` while planning the instance shape. Only set it to `true` with a known `existing_elastic_ip_allocation_id` or an approved new EIP creation plan.
