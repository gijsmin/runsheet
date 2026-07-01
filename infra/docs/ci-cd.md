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

Production is manual and GitHub Environment approval-gated:

- `.github/workflows/deploy-prd.yml` promotes an immutable image SHA/tag to selected services (`api`/`worker`). It never runs migrations.
- `.github/workflows/migrations.yml` is the only database-migration path (manual; `prd` requires approval), explicit and separate from app promotion.
- `.github/workflows/infra-apply.yml` runs OpenTofu plan/apply and Ansible bootstrap/provision (production requires approval); `.github/workflows/deploy-tools.yml` rolls out the internal tools stack.

Pages apps (`web`/`dashboard`/`external`) deploy through the single `.github/workflows/deploy-pages.yml` workflow (Cloudflare Pages, direct Wrangler upload; affected-app matrix on push, `environment`/`app` inputs on manual runs). Changesets keep changelog/versioning duties, but deployment identity is an immutable image SHA or explicit release tag.

Product-code CI (`.github/workflows/ci.yml`: typecheck/lint/test/build) is currently manual-only while the failing jobs are reworked; infra validation still runs on PRs via `.github/workflows/infra-checks.yml`.
