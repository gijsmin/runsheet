# Operations

Common operations:

```bash
task infra:check
task infra:plan ENV=dev STACK=dns
task infra:apply ENV=dev STACK=dns
task infra:deploy APP=api ENV=dev VERSION=<git-sha>
task infra:deploy APP=api ENV=dev
task infra:rollback APP=api ENV=dev
task infra:backup ENV=dev
infra/scripts/restore-check dev
```

Database migrations remain explicit and separate from app startup/deploy.
