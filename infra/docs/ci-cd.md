# CI/CD

CI uses `infra/ci/detect-changes.ts` to classify changed files.

The detector reports:

- affected apps,
- build required,
- deploy-only required,
- infra plan required,
- manual approval required,
- tools deploy required,
- reasons.

Dev deploys from `main` are automatic for VM apps:

- App source/Dockerfile/dependency changes build and push immutable SHA images, then Kamal deploy.
- Kamal config or SOPS secret changes redeploy without rebuilding by resolving the currently deployed immutable image.
- If the current image cannot be resolved safely, deploy fails rather than guessing.

Production is manual:

- `.github/workflows/deploy-prd.yml` promotes a SHA/tag to selected services with GitHub Environment approval.
- Production migrations are optional and explicit.
- Production OpenTofu applies, production Ansible runs, and tools deployment are separate manual workflows.

Pages workflows remain direct Wrangler uploads. Changesets can keep changelog/versioning duties, but deployment identity is an immutable image SHA or explicit release tag.
