# Releases And Versioning

Changesets may continue to own changelog/version package metadata.

Deployments use immutable identity:

- Dev VM deploys build and push `ghcr.io/gijsmin/runsheet-<app>:<git-sha>`.
- Production promotion accepts a Git SHA or release tag and selected services.
- Config-only and secret-only deploys redeploy the currently running immutable image tag and fail if it cannot be resolved.

Do not deploy `latest` in production.
