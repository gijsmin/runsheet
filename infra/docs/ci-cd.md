# CI/CD

GitHub Actions for CI and deploys. The backend (`api` / `worker`) deploys to the self-hosted VM with **Kamal**; the
frontends deploy to **Cloudflare Pages** with **wrangler**; database migrations are explicit and separate
([ADR 0013](../adr/0013-self-hosted-vm-ansible-kamal.md), [ADR 0016](../adr/0016-sops-age-ghcr-kamal-by-sha.md)).

## 1. Quality gate

`.github/workflows/ci.yml` runs on PRs and pushes to `main`: lint, typecheck, unit tests, build all apps, dead-code
scan (knip), AI agent parity; API integration tests against a Postgres service; and a production smoke build. CI also
validates Docker builds and requires a changeset for releasable changes.

## 2. Workflows

| Workflow | Trigger | Responsibility |
| --- | --- | --- |
| `ci.yml` | PR + push `main` | quality gate, integration, smoke, docker-build validation, changeset present |
| `deploy-dev-api.yml` / `deploy-dev-worker.yml` | push `main` (path-filtered) | build + push the GHCR image for the SHA, then Kamal-deploy it to the **dev** VM |
| `deploy-prd-api.yml` / `deploy-prd-worker.yml` | manual `workflow_dispatch` (Git SHA) | **promote** the existing GHCR image (no rebuild) and Kamal-deploy it to **prd** — `prd` Environment approval |
| `deploy-web.yml` / `deploy-dashboard.yml` / `deploy-external.yml` | push `main` (path-filtered) → **prd**; dispatch → **dev** | build + `wrangler pages deploy` the static app to its Pages project |
| `migrate-dev.yml` | manual dispatch (Git SHA) | build the migrator image, run `drizzle-kit migrate` on the **dev** VM |
| `migrate-prd.yml` | manual dispatch (Git SHA) | run migrations on **prd** (image promoted, no rebuild) — `prd` Environment approval |
| `version-packages.yml` | push `main` on `.changeset/**` | Changesets opens/updates the **Version Packages** PR (release metadata; apps are private, no publish) |

`_deploy-vm.yml` and `_migrate-vm.yml` are reusable workflows the deploy / migrate jobs call; a `build` flag toggles
build-and-push vs. promote-existing.

## 3. Dev deploy (path-filtered, automatic)

Push to `main` deploys only what changed: `apps/api/**` → **api**, `apps/worker/**` → **worker**, `packages/**` →
**both**. The affected workflow builds and pushes `ghcr.io/gijsmin/runsheet-<app>:<git-sha>` and Kamal-deploys that SHA
to the dev VM.

## 4. Prd deploy (promote, never rebuild; approval-gated)

A prd deploy is a manual `workflow_dispatch` given the **Git SHA** already built+pushed by a dev deploy; `build: false`
reuses that GHCR image. The job runs in the `prd` GitHub Environment, which **requires reviewer approval** before it
deploys. **No prd deploy or migration happens without approval.** Deploy by **Git SHA, never `latest`**.

## 5. Migrations

Migrations are **explicit and separate** from app deploys (`migrate-dev.yml` / `migrate-prd.yml`), via a dedicated
SHA-tagged **migrator** image that runs `drizzle-kit migrate` against the VM's local Postgres. Run a needed migration
**before** promoting an API that depends on the new schema. Ordering and compatibility rules: [operations.md](operations.md).

## 6. Secrets in CI

CI decrypts **SOPS + age** secrets with the `SOPS_AGE_KEY` repo secret at deploy / migrate time — no cloud KMS, no
long-lived keys. SSH to the VM uses `SSH_PRIVATE_KEY`; GHCR auth uses the automatic `GITHUB_TOKEN`. See
[secrets-sops.md](secrets-sops.md).

## 7. Cloudflare Pages CI values

`deploy-web` / `deploy-dashboard` / `deploy-external` need `CLOUDFLARE_API_TOKEN` (secret — Account → Pages: Edit, plus
R2: Edit and Zone → DNS: Edit / Zone: Read for the `cloudflare-*` OpenTofu stacks) and `CLOUDFLARE_ACCOUNT_ID`. The
wrangler `--project-name` **must** match the OpenTofu `project_name`.

## 8. PR-plan security

PR workflows **must not** use write credentials or expose secrets to untrusted forks (fork PRs can run
attacker-controlled code). `SOPS_AGE_KEY`, `SSH_PRIVATE_KEY`, and `CLOUDFLARE_API_TOKEN` are withheld from PR workflows;
deploys run only from `main` (dev) or manual dispatch (prd).
