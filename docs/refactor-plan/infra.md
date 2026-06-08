# Infrastructure Refactor Plan

## Current Structure

- Infrastructure lives under `infra/` with Terragrunt live stacks and Terraform
  modules.
- Cloud Run API and worker stacks exist under `infra/live/{dev,prd}/cloud-run-*`.
- Cloud SQL, Pub/Sub, Cloudflare Pages/DNS/R2, secrets, IAM, and networking are
  represented under `infra/live`.
- Deploy workflows live in `.github/workflows/deploy*.yml`.

## Findings

- `infra/README.md:5` says Cloud Run service stacks and deploy workflows are
  pending, but the repo now contains Cloud Run stacks and `.github/workflows/deploy.yml`.
- `infra/docs/networking.md:22` documents the default `*.run.app` bypass risk.
- `infra/live/prd/cloud-run-api/terragrunt.hcl:55` sets
  `INGRESS_TRAFFIC_ALL` and line 56 allows unauthenticated public access because
  the API is fronted by Cloudflare.
- `infra/live/prd/cloud-run-api/terragrunt.hcl:86`, line 90, and lines 96-99
  still contain production placeholders for Google OAuth, R2 endpoint, and
  Stripe prices.
- `.github/workflows/deploy.yml:180` blocks prd deploys when placeholder values
  are present.
- `infra/live/prd/cloud-sql/terragrunt.hcl:51` enables public IP for CI Cloud
  SQL Auth Proxy migrations, with no authorized networks.

## Refactor Opportunities

### Implement API Origin Protection Before Production Use

- **Severity:** High
- **Effort:** Medium
- **Impact:** Security
- **Type:** Infra/app hardening
- **Files:** `infra/docs/networking.md`,
  `infra/live/prd/cloud-run-api/terragrunt.hcl`,
  `apps/api/src/app/build-app.ts`, Secret Manager stacks
- **Problem:** Cloudflare proxying does not prevent direct access to the default
  Cloud Run URL.
- **Recommendation:** Implement the documented origin-header control or a more
  robust Cloud Run ingress/load-balancer design before serious production use.
- **Steps:** Choose control; provision secret/header; reject missing header in
  API except approved health/internal endpoints; add deploy docs.
- **Risks:** Misconfigured header can block legitimate Cloudflare traffic.
- **Verify:** Cloud Run direct URL returns 403; Cloudflare domain succeeds.

### Refresh Infrastructure Docs To Match Reality

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Operational clarity
- **Type:** Documentation
- **Files:** `infra/README.md`, `infra/docs/terraform-terragrunt.md`,
  `infra/live/*/env.hcl`, `docs/dev/operating-manual.md`
- **Problem:** Several docs describe Cloud Run stacks/deploy workflows as
  pending even though they now exist.
- **Recommendation:** Update status text and repo-reality sections.
- **Steps:** Replace stale status paragraphs; point to current workflows and
  live stack directories; keep placeholders clearly marked.
- **Risks:** None.
- **Verify:** Docs review and `rg "pending|no deployment artifacts|DOMAIN_EVENTS_RELAY"`.

### Extend Required Env Check Beyond Dev

- **Severity:** Medium
- **Effort:** Medium
- **Impact:** Release safety
- **Type:** Tooling/infra
- **Files:** `scripts/check-required-env.mjs`,
  `infra/live/dev/cloud-run-*`, `infra/live/prd/cloud-run-*`
- **Problem:** `scripts/check-required-env.mjs:53` checks dev stacks only, while
  production stacks have separate placeholder risk.
- **Recommendation:** Check both dev and prd stacks, or explicitly compare stack
  env-key parity while leaving placeholder values to deploy hard gates.
- **Steps:** Parameterize stack list; report missing keys per env/service; keep
  bespoke validator limitation documented.
- **Risks:** False positives if prd intentionally differs; encode allowed
  differences explicitly.
- **Verify:** `pnpm check:required-env`.

### Plan Cloud SQL HA Upgrade Trigger

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Reliability
- **Type:** Operational planning
- **Files:** `infra/live/prd/cloud-sql/terragrunt.hcl`,
  `infra/docs/cloud-sql.md`, `infra/docs/cost-strategy.md`
- **Problem:** Prd Cloud SQL is `db-g1-small`, ZONAL, with backups/PITR enabled.
- **Recommendation:** Keep current beta tier, but document a concrete trigger for
  REGIONAL HA before event-critical load.
- **Steps:** Update docs with trigger; do not change tier without capacity/cost
  approval.
- **Risks:** Premature HA increases cost; late HA increases event-night risk.
- **Verify:** Docs review.

## Dead Code / Unused Exports

No infra code was reported by Knip. Stale docs are the main infra cleanup item.

## Dependency Review

Terraform is a root dev dependency and ignored by Knip for the root workspace.
No dependency cleanup recommended.

## Security Notes

Origin protection and prd placeholder gates are the major infra security items.
Cloud SQL public IP is for Auth Proxy migrations; keep no-authorized-networks
and runtime private path documented.

## Performance Notes

Cloud Run API prd uses min instances 1, max 3, concurrency 40. Change only with
observed load/cost evidence.

## Test Coverage Gaps

Infrastructure tests are CI/tooling checks. Add required-env parity checks before
adding more Terraform validation wrappers.

## Recommended Order

1. Update stale infra docs.
2. Extend required-env check.
3. Implement API origin protection.
4. Document Cloud SQL HA trigger.

