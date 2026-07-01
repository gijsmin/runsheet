# Internal Tools Automation

Operator entry points are Taskfile commands:

| Command | Purpose |
| --- | --- |
| `task infra:deploy-tools ENV=dev MODE=--check` | Validate prerequisites without deploying. |
| `task infra:deploy-tools ENV=dev` | Run the full tools rollout in the approved order. |
| `task infra:deploy-tool TOOL=dozzle ENV=dev` | Deploy one tool manually. |
| `task infra:secrets:edit ENV=dev APP=tools-shared` | Edit encrypted shared tool secrets. |
| `task infra:secrets:edit ENV=dev APP=tools-beszel` | Edit encrypted Beszel pairing secrets. |

Lower-level scripts live in `infra/scripts` and are called by Taskfile/CI. They are not the public command surface.

The rollout applies Cloudflare DNS/Access only when an operator runs the manual tools command. Production remains inert while `vm_ip` is empty in `infra/tofu/envs/prd/env.tfvars`.

Cloudflare Origin CA material stays in SOPS files. It is not generated in OpenTofu state.
