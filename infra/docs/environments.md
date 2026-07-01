# Environments

`dev`:

- AWS EC2 `run-dev`, currently `18.193.145.21`.
- Cloudflare Pages projects with `-dev` suffixes.
- Automatic affected-service VM deploys from `main`.

`prd`:

- Production VM import/provision is manual.
- Production deploys require GitHub Environment approval.
- Production OpenTofu applies and Ansible runs are manual.

Environment non-secret OpenTofu inputs live in:

- `infra/tofu/envs/dev/env.tfvars`
- `infra/tofu/envs/prd/env.tfvars`
