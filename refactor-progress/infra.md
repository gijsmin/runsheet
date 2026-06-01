# infra

Area type: infra
Tracked source files: 149

## Validation Commands

- `pnpm format:fix:tf after Terraform edits`
- `terraform fmt -check -recursive . from repo root where Terraform is available`
- `terraform validate/plan in the affected live stack where credentials are available`

## Source Files

### Utilities

- [x] .gitignore
- [x] bootstrap/terraform.tfvars.example
- [x] live/dev/cloud-run-api/terragrunt.hcl
- [x] live/dev/cloud-run-worker/terragrunt.hcl
- [x] live/dev/cloud-sql/terragrunt.hcl
- [x] live/dev/cloudflare-dns/terragrunt.hcl
- [x] live/dev/cloudflare-pages-dashboard/terragrunt.hcl
- [x] live/dev/cloudflare-pages-web/terragrunt.hcl
- [x] live/dev/cloudflare-r2/terragrunt.hcl
- [x] live/dev/env.hcl
- [x] live/dev/iam/terragrunt.hcl
- [x] live/dev/network/terragrunt.hcl
- [x] live/dev/project-services/terragrunt.hcl
- [x] live/dev/pubsub-worker-subscriptions/terragrunt.hcl
- [x] live/dev/pubsub/terragrunt.hcl
- [x] live/dev/secrets/terragrunt.hcl
- [x] live/prd/cloud-run-api/terragrunt.hcl
- [x] live/prd/cloud-run-worker/terragrunt.hcl
- [x] live/prd/cloud-sql/terragrunt.hcl
- [x] live/prd/cloudflare-dns/terragrunt.hcl
- [x] live/prd/cloudflare-pages-dashboard/terragrunt.hcl
- [x] live/prd/cloudflare-pages-web/terragrunt.hcl
- [x] live/prd/cloudflare-r2/terragrunt.hcl
- [x] live/prd/env.hcl
- [x] live/prd/iam/terragrunt.hcl
- [x] live/prd/network/terragrunt.hcl
- [x] live/prd/project-services/terragrunt.hcl
- [x] live/prd/pubsub-worker-subscriptions/terragrunt.hcl
- [x] live/prd/pubsub/terragrunt.hcl
- [x] live/prd/secrets/terragrunt.hcl
- [x] live/root.hcl

### Docs

- [x] adr/0001-use-gcp-cloudflare.md
- [x] adr/0002-use-cloud-run-not-kubernetes.md
- [x] adr/0003-use-cloud-sql-not-self-hosted-postgres.md
- [x] adr/0004-use-sops-secret-manager.md
- [x] adr/0005-use-terraform-terragrunt.md
- [x] adr/0006-deploy-cloud-run-through-terraform-with-no-deployment-manifest.md
- [x] adr/0007-use-changesets-for-release-prs.md
- [x] adr/0008-adopt-pubsub-push-as-async-target.md
- [x] adr/0009-ssr-web-on-cloud-run.md
- [x] adr/0010-separate-marketing-and-dashboard.md
- [x] bootstrap/README.md
- [x] docs/ci-cd.md
- [x] docs/cloud-run-deploy-runbook.md
- [x] docs/cloud-run.md
- [x] docs/cloud-sql.md
- [x] docs/cloudflare-pages.md
- [x] docs/cost-strategy.md
- [x] docs/docker-images.md
- [x] docs/environments.md
- [x] docs/gcp-projects.md
- [x] docs/iam.md
- [x] docs/implementation-roadmap.md
- [x] docs/internal-api-and-ssr.md
- [x] docs/networking.md
- [x] docs/observability.md
- [x] docs/open-questions.md
- [x] docs/operations.md
- [x] docs/overview.md
- [x] docs/pubsub-worker.md
- [x] docs/releases-and-versioning.md
- [x] docs/secrets-sops.md
- [x] docs/terraform-terragrunt.md
- [x] live/dev/cloud-sql/README.md
- [x] live/dev/network/README.md
- [x] live/dev/pubsub/README.md
- [x] live/dev/README.md
- [x] live/README.md
- [x] modules/artifact-registry/README.md
- [x] modules/cloud-run-service/README.md
- [x] modules/cloud-sql/README.md
- [x] modules/cloudflare-dns/README.md
- [x] modules/cloudflare-pages/README.md
- [x] modules/cloudflare-r2/README.md
- [x] modules/github-oidc/README.md
- [x] modules/network/README.md
- [x] modules/project-services/README.md
- [x] modules/pubsub-subscriptions/README.md
- [x] modules/pubsub/README.md
- [x] modules/secrets/README.md
- [x] modules/service-accounts/README.md
- [x] modules/sops-kms/README.md
- [x] modules/tfstate/README.md
- [x] README.md

### Infrastructure

- [x] bootstrap/main.tf
- [x] bootstrap/outputs.tf
- [x] bootstrap/providers.tf
- [x] bootstrap/variables.tf
- [x] bootstrap/versions.tf
- [x] modules/artifact-registry/main.tf
- [x] modules/artifact-registry/outputs.tf
- [x] modules/artifact-registry/variables.tf
- [x] modules/artifact-registry/versions.tf
- [x] modules/cloud-run-service/main.tf
- [x] modules/cloud-run-service/outputs.tf
- [x] modules/cloud-run-service/variables.tf
- [x] modules/cloud-run-service/versions.tf
- [x] modules/cloud-sql/main.tf
- [x] modules/cloud-sql/outputs.tf
- [x] modules/cloud-sql/variables.tf
- [x] modules/cloud-sql/versions.tf
- [x] modules/cloudflare-dns/main.tf
- [x] modules/cloudflare-dns/outputs.tf
- [x] modules/cloudflare-dns/variables.tf
- [x] modules/cloudflare-dns/versions.tf
- [x] modules/cloudflare-pages/main.tf
- [x] modules/cloudflare-pages/outputs.tf
- [x] modules/cloudflare-pages/variables.tf
- [x] modules/cloudflare-pages/versions.tf
- [x] modules/cloudflare-r2/main.tf
- [x] modules/cloudflare-r2/outputs.tf
- [x] modules/cloudflare-r2/variables.tf
- [x] modules/cloudflare-r2/versions.tf
- [x] modules/github-oidc/main.tf
- [x] modules/github-oidc/outputs.tf
- [x] modules/github-oidc/variables.tf
- [x] modules/github-oidc/versions.tf
- [x] modules/network/main.tf
- [x] modules/network/outputs.tf
- [x] modules/network/variables.tf
- [x] modules/network/versions.tf
- [x] modules/project-services/main.tf
- [x] modules/project-services/outputs.tf
- [x] modules/project-services/variables.tf
- [x] modules/project-services/versions.tf
- [x] modules/pubsub-subscriptions/main.tf
- [x] modules/pubsub-subscriptions/outputs.tf
- [x] modules/pubsub-subscriptions/variables.tf
- [x] modules/pubsub-subscriptions/versions.tf
- [x] modules/pubsub/main.tf
- [x] modules/pubsub/outputs.tf
- [x] modules/pubsub/variables.tf
- [x] modules/pubsub/versions.tf
- [x] modules/secrets/main.tf
- [x] modules/secrets/outputs.tf
- [x] modules/secrets/variables.tf
- [x] modules/secrets/versions.tf
- [x] modules/service-accounts/main.tf
- [x] modules/service-accounts/outputs.tf
- [x] modules/service-accounts/variables.tf
- [x] modules/service-accounts/versions.tf
- [x] modules/sops-kms/main.tf
- [x] modules/sops-kms/outputs.tf
- [x] modules/sops-kms/variables.tf
- [x] modules/sops-kms/versions.tf
- [x] modules/tfstate/main.tf
- [x] modules/tfstate/outputs.tf
- [x] modules/tfstate/variables.tf
- [x] modules/tfstate/versions.tf

## Excluded Files

- None.

## Batch Notes

- Reviewed tracked live stacks, reusable Terraform modules, bootstrap files, ADRs, infra docs, and module docs under the shared infra/docs/config templates.
- Removed the stale SSR-era `web-runtime` service account from dev/prd IAM stacks and unused secrets dependency mocks. Blast radius: next apply will delete that unused service account if it exists in state; there is no Cloud Run web service after ADR 0010.
- Replaced hard-coded `(dev)` service-account display names with `${local.env.locals.env}` so the same live-stack shape stays correct in dev and prd.
- Fixed the prd Pub/Sub subscription mock worker URL from `dev-worker-example` to `prd-worker-example`.
- Updated infra docs for current Cloudflare Pages behavior, runtime secret names (`TOKEN_SECRET`, `S3_*`, mail/billing secrets), Cloud SQL `POSTGRES_18` + proxy-only public migration path, and the current dev stack order.
- Validation passed: `pnpm format:fix:tf`, `terraform fmt -check -recursive infra`, `pnpm check:pubsub-sync`, `pnpm check:required-env`, `terraform init -backend=false` + `terraform validate` for `infra/bootstrap` and every `infra/modules/*` module.
- Not run: Terragrunt live-stack `validate`/`plan`, because `terragrunt` is not installed in this environment and cloud credentials are not configured.

## Area Verification

- [x] Terraform formatting/validation completed where available
- [x] Variables, outputs, modules, and live stack assumptions reviewed
- [x] Secrets and state handling reviewed
- [x] Blast radius documented for non-trivial changes

## Progress Rules

- A file checkbox may only be checked after the relevant shared file review template has been applied.
- Only add notes under a file when useful; keep notes short and factual.
- Do not mark a file complete after only formatting, import cleanup, or JSDoc changes.
- If no code change is useful, a short note such as `Reviewed, no useful changes needed.` is enough.
- If validation cannot run, record the blocker and residual risk before moving on.

## Leave Unchanged Rules

- Leave a file unchanged when the current implementation is clear, typed, convention-compliant, tested enough for its risk, and not meaningfully duplicated.
- Do not churn stable files for wording, formatting, or JSDoc-only changes unless the file is already being edited for a substantive reason.
- Do not split a file solely because it is large; split only when ownership or readability improves.

## Helper Extraction Rules

- Extract a helper when it names complex logic, removes real duplication, or isolates a meaningful edge case.
- Keep helpers local until reuse across files is real or a repo pattern already provides a shared location.
- Do not create broad `utils.ts` or dumping-ground files; use specific names and existing concern folders.

## Shared Utility Rules

- Create shared utilities only when at least two real consumers benefit or the concern is genuinely cross-cutting.
- Prefer existing package exports and local helpers before adding a new public API.
- Review every consumer when changing shared utility behavior or exported types.

## Risky Change Rules

- Extra care is required for auth, permissions, workspace isolation, payment/billing, email delivery, file storage, Pub/Sub, webhook, migration, i18n, and router changes.
- Do not edit generated files by hand; regenerate through the documented commands.
- Do not read or log secrets, tokens, cookies, password hashes, raw passwords, payment details, or raw auth headers.
- Do not remove files based only on Knip or search output when framework conventions, route generation, dynamic imports, or config references may apply.
- Infrastructure-specific review: preserve module interfaces and live-stack assumptions; document credential-dependent validation that cannot run locally.

## Safety Rules

- Do not change behavior intentionally.
- Do not remove dynamic/framework-referenced files without proving they are unused.
- Do not weaken types or validation.
- Do not remove UI states.
- Do not remove auth/permission checks.
- Do not move side effects across transaction boundaries without understanding consequences.
- Do not add abstractions unless they reduce real duplication or clarify difficult logic.
- Do not mark a file complete after only formatting, JSDoc, or import cleanup.

## Do Not Mark Complete Until

- The relevant shared file review template has been applied to the file.
- Relevant area verification items have been considered.
- Any change has targeted validation or a documented validation blocker.
- No known refactor-introduced failures remain.

## File Review Templates

### React component/page template

A React component/page file may only be marked complete after checking:

- Main component is near the top after imports/types/constants
- File structure is readable and consistent
- Names are clear and domain-specific
- Helpers/subcomponents are reviewed or extracted
- Props and types are reviewed
- State and effects are reviewed
- Forms and validation are reviewed where relevant
- Data fetching and mutations are reviewed where relevant
- Loading, error, empty, and disabled states are preserved
- Accessibility, keyboard behavior, and focus behavior are reviewed
- Responsive styling is reviewed
- Rendering performance is reviewed
- Duplication, dead code, and unused imports are removed
- JSDoc and inline comments are reviewed
- Tests are updated or confirmed unnecessary

### Hook template

A hook file may only be marked complete after checking:

- Hook responsibility is clear
- Inputs and outputs are typed clearly
- State and effects are reviewed
- Dependencies are reviewed
- Cleanup/unsubscribe behavior is reviewed where relevant
- Data fetching/cache behavior is reviewed where relevant
- Error/loading behavior is reviewed where relevant
- Reuse and duplication are reviewed
- JSDoc and inline comments are reviewed
- Tests are updated or confirmed unnecessary

### API/handler/route/resolver template

An API/handler/route/resolver file may only be marked complete after checking:

- Main export is near the top after imports/types/constants
- File structure is readable and consistent
- Names are clear and domain-specific
- Helpers are reviewed or extracted
- Request validation is reviewed
- Response shape is reviewed
- Auth, permission, and tenant/workspace scoping are reviewed
- Error handling and status codes are reviewed
- Database queries and transactions are reviewed
- Side effects and logging are reviewed
- Idempotency and race condition risks are reviewed where relevant
- Duplication, dead code, and unused imports are removed
- JSDoc and inline comments are reviewed
- Tests are updated or confirmed unnecessary

### Utility/helper template

A utility/helper file may only be marked complete after checking:

- Responsibility is clear
- Names and readability are reviewed
- Types are reviewed
- Edge cases are reviewed
- Duplication is reviewed
- Public export necessity is reviewed
- Call sites are reviewed if changed
- JSDoc and inline comments are reviewed
- Tests are updated or confirmed unnecessary

### Schema/validation template

A schema/validation file may only be marked complete after checking:

- Boundary responsibility is clear
- Required, optional, nullable, and nullish behavior is reviewed
- Defaults, transforms, and refinements are reviewed
- Enum and status handling is reviewed
- Input/output type inference is reviewed
- Error messages are reviewed
- Backward compatibility is reviewed
- Call sites are reviewed if changed
- Tests are updated or confirmed unnecessary

### Database/repository template

A database/repository file may only be marked complete after checking:

- Query/schema responsibility is clear
- Query correctness and return shapes are reviewed
- Transaction usage is reviewed where relevant
- Relation loading and N+1 risks are reviewed
- Index and where-clause assumptions are reviewed
- Tenant/workspace scoping is reviewed where relevant
- Soft-delete/revoked/deleted state handling is reviewed
- Status, date, and money handling are reviewed where relevant
- Tests are updated or confirmed unnecessary

### Test template

A test file may only be marked complete after checking:

- Test purpose is clear
- Assertions remain meaningful
- Mocks and fixtures are reviewed
- Duplication is reviewed
- Critical edge cases are reviewed
- Async behavior is reviewed
- Test names are reviewed
- Dead setup is removed
- Test still passes

### Config/build template

A config/build file may only be marked complete after checking:

- Config purpose is clear
- Environment assumptions are reviewed
- Build and CI compatibility is reviewed
- Exports and imports are reviewed
- Duplication and dead config are reviewed
- Relevant validation command is identified

### Docs template

A docs file may only be marked complete after checking:

- Document purpose is clear
- Facts are checked against code or canonical docs where relevant
- Terminology matches product glossary/domain docs
- Commands and paths are reviewed
- Outdated instructions are removed or flagged
- Open questions or assumptions are documented
- No invented behavior is added

### Infrastructure template

An infrastructure file may only be marked complete after checking:

- Infrastructure purpose is clear
- Variables and outputs are reviewed
- Secrets and state handling are reviewed
- Provider/module compatibility is reviewed
- Plan/apply blast radius is considered
- Formatting/validation command is identified

### Asset template

An asset file may only be marked complete after checking:

- Asset purpose and references are reviewed
- Naming and placement are reviewed
- Accessibility/alt-text impact is reviewed where relevant
- Build/static serving impact is reviewed
- No risky asset removal happens without reference proof

## Definition of Done

This area is complete only when:

- [x] Every listed source file is checked
- [x] Every changed file has been formatted
- [x] Every changed file has been typechecked through the strongest available command
- [x] Relevant tests have been run
- [x] Knip/dead-code findings for this area have been reviewed where applicable
- [x] No known refactor-introduced failures remain
- [x] Remaining risks or skipped files for infra are documented
