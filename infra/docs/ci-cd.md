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
builds and deploys Cloud Run API/worker changes through Terraform.

Added in the hardening pass (all implemented): [`sync-secrets.yml`](../../.github/workflows/sync-secrets.yml)
(SOPS → Secret Manager + revision roll), [`infra-apply.yml`](../../.github/workflows/infra-apply.yml) (protected
foundation apply), [`release-production.yml`](../../.github/workflows/release-production.yml) (promote tested digests to
prd), [`version-packages.yml`](../../.github/workflows/version-packages.yml) (Version Packages PR). CI now also validates
Docker builds, blocks unacknowledged destructive migrations, and requires a changeset for releasable changes.

## 2. Workflows (all implemented unless noted)

| Workflow | Trigger | Responsibility |
| --- | --- | --- |
| `ci.yml` | PR + push `main` | Quality gate, integration, smoke, **docker-build validation**, **migration safety**, **changeset present**. |
| `deploy-web.yml` | push `main` (prd) / manual (dev) | Build `apps/web` (static prerender), verify output, `wrangler pages deploy` to the env's Pages project. |
| `deploy-dashboard.yml` | push `main` (prd) / manual (dev) | Build `apps/dashboard` (Vite), `wrangler pages deploy` to the env's Pages project. |
| `deploy.yml` | push `main` (**dev**) / manual | Build changed **Cloud Run** services (`api`/`worker`), push SHA images, resolve digest, Terraform-apply the dev service stack. prd is a separate workflow. |
| `infra-plan.yml` | PR touching `infra/` | Read-only `tofu plan` (plan SA) for foundation stacks. |
| `infra-apply.yml` | push `main` (dev) / dispatch (prd) | Apply foundation stacks with the deploy SA; prd Environment-gated. |
| `sync-secrets.yml` | SOPS dev change (auto) / dispatch (prd) | Decrypt SOPS via KMS → Secret Manager versions → roll affected Cloud Run revisions (prd protected). **Default reviewed secret path.** |
| `roll-service.yml` | manual dispatch | Roll **one** Cloud Run service by reusing its current digest — config / break-glass-secret / manual rolls, **no rebuild, no SM writes**. Not the default secret path (that's `sync-secrets.yml`); prd Environment-gated. |
| `version-packages.yml` | push `main` | Changesets opens/updates the **Version Packages** PR. |
| `release-production.yml` | manual dispatch (later: Version Packages PR merge) | Resolve `sha-<git-sha>` digests (fail if missing — **never rebuild**), optional version tag; **GitHub Environment approval**, then prd migrate + apply the prd Cloud Run stacks with the promoted digests. |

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

Merging the Version Packages PR creates a **production deploy candidate**. The `release-production.yml` workflow (today
manual dispatch; Version-Packages-merge auto-start is a future enhancement) **must pause before any prd migrate/apply
step** behind **GitHub Environment approval**. **No prd Terraform apply, migration, or Cloud Run revision update happens
without approval.** Release-PR merge = *candidate*; GitHub Environment approval = *permission to apply/deploy*.

- The workflow detects released apps (changed `package.json` versions), resolves the corresponding **image digests**,
  tags them with the versions, runs `terraform plan` for affected prd stacks, then — behind approval — runs migrations
  if needed, applies, and smoke-checks. Detail and ordering: [releases-and-versioning.md](releases-and-versioning.md) and
  [operations.md](operations.md).

### Image promotion rule (Decided — promote, don't rebuild; built as release-production.yml)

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

### Cloud Run API custom domain

`infra/live/{dev,prd}/cloud-run-api-domain` is a foundation stack applied by `infra-apply` (dev on push, prd on dispatch). It maps `api.<domain>` to the `<env>-api` Cloud Run service and creates the required DNS-only CNAME in Cloudflare. Requires a one-time domain verification — see [cloud-run-domain-mapping.md](cloud-run-domain-mapping.md).
