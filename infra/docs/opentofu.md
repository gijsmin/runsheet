# OpenTofu Operations

The previous orchestration layer has been removed. Plain OpenTofu roots live under `infra/tofu/envs/<env>`.

Use Taskfile:

```bash
task infra:plan ENV=dev STACK=dns
task infra:apply ENV=dev STACK=dns
```

State uses the existing R2/S3 backend and former state keys. Do not migrate state keys without an approved state migration plan.
