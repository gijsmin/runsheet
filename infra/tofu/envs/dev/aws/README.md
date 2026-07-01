# dev AWS VM root

This root introduces OpenTofu ownership for the existing dev EC2 host, but it must not be applied before import.

Known repo inventory:

- instance name: `run-dev`
- region: `eu-central-1`
- instance type: `t3a.medium`
- current public IPv4: `18.193.145.21`
- bootstrap SSH key pair: `run-sh-key`
- private IPv4: `172.31.43.78`
- root volume: 80 GiB `gp3`

Safe import sequence:

1. In AWS, record the existing EC2 instance ID, VPC ID, subnet ID, security group ID, root volume ID, and any Elastic IP allocation ID.
2. Fill `terraform.tfvars` with the real AMI, VPC, subnet, admin CIDRs, and EIP allocation ID if one already exists.
3. Run `tofu init -migrate-state=false` in this directory.
4. Import existing resources only:

```bash
tofu import module.vm.aws_instance.this i-EXISTING_DEV_INSTANCE_ID
tofu import module.vm.aws_security_group.this sg-EXISTING_DEV_SECURITY_GROUP_ID
```

5. If an EIP already exists and should be managed, set `enable_elastic_ip = true`, set `existing_elastic_ip_allocation_id`, then import the association only after confirming it matches the live IP:

```bash
tofu import module.vm.aws_eip_association.this[0] eipassoc-EXISTING_ASSOCIATION_ID
```

Rollback if import fails:

- Do not apply.
- Remove the failed local state address with `tofu state rm <address>` if it was partially imported.
- Restore `terraform.tfvars` to the prior values and keep using the existing Ansible/Kamal host files.
