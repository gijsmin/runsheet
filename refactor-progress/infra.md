# infra

Area type: infra
Tracked source files: 149

## Validation Commands

- `pnpm format:fix:tf after Terraform edits`
- `terraform fmt -check -recursive . from repo root where Terraform is available`
- `terraform validate/plan in the affected live stack where credentials are available`

## Source Files

### Utilities

- [ ] .gitignore
- [ ] bootstrap/terraform.tfvars.example
- [ ] live/dev/cloud-run-api/terragrunt.hcl
- [ ] live/dev/cloud-run-worker/terragrunt.hcl
- [ ] live/dev/cloud-sql/terragrunt.hcl
- [ ] live/dev/cloudflare-dns/terragrunt.hcl
- [ ] live/dev/cloudflare-pages-dashboard/terragrunt.hcl
- [ ] live/dev/cloudflare-pages-web/terragrunt.hcl
- [ ] live/dev/cloudflare-r2/terragrunt.hcl
- [ ] live/dev/env.hcl
- [ ] live/dev/iam/terragrunt.hcl
- [ ] live/dev/network/terragrunt.hcl
- [ ] live/dev/project-services/terragrunt.hcl
- [ ] live/dev/pubsub-worker-subscriptions/terragrunt.hcl
- [ ] live/dev/pubsub/terragrunt.hcl
- [ ] live/dev/secrets/terragrunt.hcl
- [ ] live/prd/cloud-run-api/terragrunt.hcl
- [ ] live/prd/cloud-run-worker/terragrunt.hcl
- [ ] live/prd/cloud-sql/terragrunt.hcl
- [ ] live/prd/cloudflare-dns/terragrunt.hcl
- [ ] live/prd/cloudflare-pages-dashboard/terragrunt.hcl
- [ ] live/prd/cloudflare-pages-web/terragrunt.hcl
- [ ] live/prd/cloudflare-r2/terragrunt.hcl
- [ ] live/prd/env.hcl
- [ ] live/prd/iam/terragrunt.hcl
- [ ] live/prd/network/terragrunt.hcl
- [ ] live/prd/project-services/terragrunt.hcl
- [ ] live/prd/pubsub-worker-subscriptions/terragrunt.hcl
- [ ] live/prd/pubsub/terragrunt.hcl
- [ ] live/prd/secrets/terragrunt.hcl
- [ ] live/root.hcl

### Docs

- [ ] adr/0001-use-gcp-cloudflare.md
- [ ] adr/0002-use-cloud-run-not-kubernetes.md
- [ ] adr/0003-use-cloud-sql-not-self-hosted-postgres.md
- [ ] adr/0004-use-sops-secret-manager.md
- [ ] adr/0005-use-terraform-terragrunt.md
- [ ] adr/0006-deploy-cloud-run-through-terraform-with-no-deployment-manifest.md
- [ ] adr/0007-use-changesets-for-release-prs.md
- [ ] adr/0008-adopt-pubsub-push-as-async-target.md
- [ ] adr/0009-ssr-web-on-cloud-run.md
- [ ] adr/0010-separate-marketing-and-dashboard.md
- [ ] bootstrap/README.md
- [ ] docs/ci-cd.md
- [ ] docs/cloud-run-deploy-runbook.md
- [ ] docs/cloud-run.md
- [ ] docs/cloud-sql.md
- [ ] docs/cloudflare-pages.md
- [ ] docs/cost-strategy.md
- [ ] docs/docker-images.md
- [ ] docs/environments.md
- [ ] docs/gcp-projects.md
- [ ] docs/iam.md
- [ ] docs/implementation-roadmap.md
- [ ] docs/internal-api-and-ssr.md
- [ ] docs/networking.md
- [ ] docs/observability.md
- [ ] docs/open-questions.md
- [ ] docs/operations.md
- [ ] docs/overview.md
- [ ] docs/pubsub-worker.md
- [ ] docs/releases-and-versioning.md
- [ ] docs/secrets-sops.md
- [ ] docs/terraform-terragrunt.md
- [ ] live/dev/cloud-sql/README.md
- [ ] live/dev/network/README.md
- [ ] live/dev/pubsub/README.md
- [ ] live/dev/README.md
- [ ] live/README.md
- [ ] modules/artifact-registry/README.md
- [ ] modules/cloud-run-service/README.md
- [ ] modules/cloud-sql/README.md
- [ ] modules/cloudflare-dns/README.md
- [ ] modules/cloudflare-pages/README.md
- [ ] modules/cloudflare-r2/README.md
- [ ] modules/github-oidc/README.md
- [ ] modules/network/README.md
- [ ] modules/project-services/README.md
- [ ] modules/pubsub-subscriptions/README.md
- [ ] modules/pubsub/README.md
- [ ] modules/secrets/README.md
- [ ] modules/service-accounts/README.md
- [ ] modules/sops-kms/README.md
- [ ] modules/tfstate/README.md
- [ ] README.md

### Infrastructure

- [ ] bootstrap/main.tf
- [ ] bootstrap/outputs.tf
- [ ] bootstrap/providers.tf
- [ ] bootstrap/variables.tf
- [ ] bootstrap/versions.tf
- [ ] modules/artifact-registry/main.tf
- [ ] modules/artifact-registry/outputs.tf
- [ ] modules/artifact-registry/variables.tf
- [ ] modules/artifact-registry/versions.tf
- [ ] modules/cloud-run-service/main.tf
- [ ] modules/cloud-run-service/outputs.tf
- [ ] modules/cloud-run-service/variables.tf
- [ ] modules/cloud-run-service/versions.tf
- [ ] modules/cloud-sql/main.tf
- [ ] modules/cloud-sql/outputs.tf
- [ ] modules/cloud-sql/variables.tf
- [ ] modules/cloud-sql/versions.tf
- [ ] modules/cloudflare-dns/main.tf
- [ ] modules/cloudflare-dns/outputs.tf
- [ ] modules/cloudflare-dns/variables.tf
- [ ] modules/cloudflare-dns/versions.tf
- [ ] modules/cloudflare-pages/main.tf
- [ ] modules/cloudflare-pages/outputs.tf
- [ ] modules/cloudflare-pages/variables.tf
- [ ] modules/cloudflare-pages/versions.tf
- [ ] modules/cloudflare-r2/main.tf
- [ ] modules/cloudflare-r2/outputs.tf
- [ ] modules/cloudflare-r2/variables.tf
- [ ] modules/cloudflare-r2/versions.tf
- [ ] modules/github-oidc/main.tf
- [ ] modules/github-oidc/outputs.tf
- [ ] modules/github-oidc/variables.tf
- [ ] modules/github-oidc/versions.tf
- [ ] modules/network/main.tf
- [ ] modules/network/outputs.tf
- [ ] modules/network/variables.tf
- [ ] modules/network/versions.tf
- [ ] modules/project-services/main.tf
- [ ] modules/project-services/outputs.tf
- [ ] modules/project-services/variables.tf
- [ ] modules/project-services/versions.tf
- [ ] modules/pubsub-subscriptions/main.tf
- [ ] modules/pubsub-subscriptions/outputs.tf
- [ ] modules/pubsub-subscriptions/variables.tf
- [ ] modules/pubsub-subscriptions/versions.tf
- [ ] modules/pubsub/main.tf
- [ ] modules/pubsub/outputs.tf
- [ ] modules/pubsub/variables.tf
- [ ] modules/pubsub/versions.tf
- [ ] modules/secrets/main.tf
- [ ] modules/secrets/outputs.tf
- [ ] modules/secrets/variables.tf
- [ ] modules/secrets/versions.tf
- [ ] modules/service-accounts/main.tf
- [ ] modules/service-accounts/outputs.tf
- [ ] modules/service-accounts/variables.tf
- [ ] modules/service-accounts/versions.tf
- [ ] modules/sops-kms/main.tf
- [ ] modules/sops-kms/outputs.tf
- [ ] modules/sops-kms/variables.tf
- [ ] modules/sops-kms/versions.tf
- [ ] modules/tfstate/main.tf
- [ ] modules/tfstate/outputs.tf
- [ ] modules/tfstate/variables.tf
- [ ] modules/tfstate/versions.tf

## Excluded Files

- None.

## Area Verification

- [ ] Terraform formatting/validation completed where available
- [ ] Variables, outputs, modules, and live stack assumptions reviewed
- [ ] Secrets and state handling reviewed
- [ ] Blast radius documented for non-trivial changes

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

- [ ] Every listed source file is checked
- [ ] Every changed file has been formatted
- [ ] Every changed file has been typechecked through the strongest available command
- [ ] Relevant tests have been run
- [ ] Knip/dead-code findings for this area have been reviewed where applicable
- [ ] No known refactor-introduced failures remain
- [ ] Remaining risks or skipped files for infra are documented
