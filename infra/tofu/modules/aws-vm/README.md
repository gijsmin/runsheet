# aws-vm

Defines the Runsheet VM, security group, optional Elastic IP, and outputs needed by Ansible and Kamal.

Safety rules:

- Import existing instances and security groups before any apply.
- Keep `enable_elastic_ip = false` until an EIP association is explicitly planned and approved.
- Do not expose Postgres, Valkey, Redis, or the Docker socket publicly.
- `prevent_destroy = true` is enabled on the instance.

Import examples are documented in the environment roots under `infra/tofu/envs/<env>/aws/README.md`.
