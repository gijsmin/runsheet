# CI/CD

GitHub Actions for CI and deploys. This doc describes the current workflows and
remaining planned responsibilities.

## 1. Today (Decided baseline)

`.github/workflows/ci.yml` runs on PRs and pushes to `main`:

- **Quality gate** — lint, typecheck, unit tests, build all apps, dead-code scan (knip), AI agent parity (Turbo-cached).
- **API integration tests** — boots Postgres 16, runs integration tests against `TEST_DATABASE_URL`.
- **Production smoke** — builds `api`/`worker`/`dashboard` in prd mode, probes readiness/health, asserts the dashboard
  bundle has no localhost URLs.

**Deploy workflows exist:** [`deploy-web.yml`](../../.github/workflows/deploy-web.yml) and
[`deploy-dashboard.yml`](../../.github/workflows/deploy-dashboard.yml) build and `wrangler pages deploy` the marketing
site and dashboard per environment (push to `main` → prd; manual dispatch → dev). [`deploy.yml`](../../.github/workflows/deploy.yml)
builds and deploys Cloud Run API/worker changes through Terraform. Secret-sync remains planned.

## 2. Planned workflows (Decided responsibilities, not implemented)

| Workflow (planned) | Trigger | Responsibility |
| --- | --- | --- |
| `ci.yml` *(exists)* | PR + push `main` | Quality gate, integration, smoke. |
| `deploy-web.yml` *(exists)* | push `main` (prd) / manual (dev) | Build `apps/web` (static prerender), verify output, `wrangler pages deploy` to the env's Pages project. |
| `deploy-dashboard.yml` *(exists)* | push `main` (prd) / manual (dev) | Build `apps/dashboard` (Vite), `wrangler pages deploy` to the env's Pages project. |
| `deploy.yml` *(exists)* | push `main` / manual | Build changed **Cloud Run** services (`api`/`worker`), push SHA images, resolve digest, Terraform-apply the selected service stack. |
| `version-packages.yml` | push `main` | Changesets opens/updates the **Version Packages** PR. |
| `release-prd.yml` | Version Packages PR **merged** (creates a *candidate*) or manual | Promote/tag image digests with versions; **pause for GitHub Environment approval**, then Terraform-apply affected **prd** stacks. |
| `sync-secrets.yml` | SOPS file change | Decrypt SOPS → write Secret Manager versions (dev auto, prd protected). |
| `infra-plan.yml` | PR touching `infra/` | `terraform plan` for affected stacks; post plan for review. |

### Cloudflare Pages secrets (Decided — used by deploy-web / deploy-dashboard)

Both Pages workflows need two values (repository- or per-Environment-scoped):

- **`CLOUDFLARE_API_TOKEN`** *(secret)* — scopes: Account → Cloudflare Pages: Edit (plus R2: Edit and Zone → DNS: Edit,
  Zone: Read for the Terraform `cloudflare-*` stacks).
- **`CLOUDFLARE_ACCOUNT_ID`** *(not sensitive)* — the account that owns the Pages projects.

The wrangler `--project-name` **must** match the Terraform Pages `project_name` (`runsheet-web-<env>` /
`runsheet-dashboard-<env>`). `deploy-dev.yml` / `release-prd.yml` below cover **only** the Cloud Run services
(`api`, `worker`).

## 3. Dev deployment (Decided)

```mermaid
flowchart LR
  push[push to main] --> detect[Detect affected services\nby changed files]
  detect --> build[Build only changed services]
  build --> img[Push sha-<git-sha> image]
  img --> digest[Resolve digest]
  digest --> apply[Terraform apply changed\ndev service stack]
```

- Detect affected services from changed files; **build only what changed**. Do not deploy all services if one changed.
- **App change:** new digest → Terraform. **Config-only change:** read current Cloud Run image → Terraform (the
  current-image fallback pattern from [terraform-terragrunt.md](terraform-terragrunt.md)).
- **Shared-infra change:** apply only the relevant dev infra stack.
- Use **GitHub Actions concurrency** to prevent overlapping dev deploys.

## 4. Don't redeploy on version-only commits (Decided)

Changesets commits edit `package.json` versions and `CHANGELOG.md`. These must **not** trigger a rebuild/redeploy on
their own:

- `package.json` **version**-field-only change **+** `CHANGELOG.md` → **ignored** by `deploy-dev`.
- `package.json` **dependency/script** change, or a lockfile change, or source/runtime-config change → **build** the
  affected app.

So the change-detection logic distinguishes a version bump from a meaningful change. Otherwise every release PR would
needlessly redeploy dev.

## 5. Production deployment (Decided — approval-gated, never automatic)

Merging the Version Packages PR creates a **production deploy candidate**. The `release-prd.yml` workflow may start
automatically, but it **must pause before any prd plan/apply/deploy step** behind **GitHub Environment approval**. **No
prd Terraform apply, migration, or Cloud Run revision update happens without approval.** Release-PR merge = *candidate*;
GitHub Environment approval = *permission to apply/deploy*.

- The workflow detects released apps (changed `package.json` versions), resolves the corresponding **image digests**,
  tags them with the versions, runs `terraform plan` for affected prd stacks, then — behind approval — runs migrations
  if needed, applies, and smoke-checks. Detail and ordering: [releases-and-versioning.md](releases-and-versioning.md) and
  [operations.md](operations.md).

### Initial release-prd image rule (Decided — promote, don't rebuild; not built yet)

- **Prefer promotion, not rebuild.**
- Resolve the **source commit before the Version Packages commit**.
- For each released service, a `sha-<git-sha>` image **must already exist** in Artifact Registry.
- The workflow **tags that existing digest** with the package version and deploys that digest.
- If the required SHA image is **missing, the workflow fails** (no silent rebuild).
- Rebuild-on-release is allowed **only behind an explicit future escape hatch**, never by default.

The remaining open detail (how to locate/verify the exact source image) is tracked in
[open-questions.md](open-questions.md) and [releases-and-versioning.md](releases-and-versioning.md) §5.

## 6. Migrations in CI (Decided)

DB migrations run from CI/CD (`pnpm db:migrate`), **not** from Cloud Run startup. Ordering and compatibility rules:
[operations.md](operations.md).

## 7. CI identity (Decided)

CI authenticates to GCP via **GitHub OIDC / Workload Identity Federation** as `github-deploy` — no long-lived JSON keys
([iam.md](iam.md), [secrets-sops.md](secrets-sops.md)).

## 8. PR-plan security (Decided)

PR plans **must not use write credentials**. For untrusted forks, do **not** expose GCP credentials or secrets to PR
workflows (fork PRs can run attacker-controlled code). While the repo stays private this risk is lower, but design for
safety by default: `infra-plan.yml` should default to **read-only or no-cloud** validation — `terraform validate`/format,
or `plan` only with a read-scoped, short-lived OIDC identity — **never** an identity that can `apply`. The
**`CLOUDFLARE_API_TOKEN`** is likewise withheld from untrusted-fork PR workflows.
