# Documentation Refactor Plan

## Current Structure

- Root orientation is in `README.md`, `AGENTS.md`, `CLAUDE.md`, and
  `docs/ai/ENTRYPOINTS.md`.
- Canonical engineering rules live in `docs/dev/operating-manual.md`.
- Infra docs live under `infra/docs`.
- Historical and current implementation specs live under `docs/specs` and
  `docs/tasks`.
- Previous refactor-related docs exist under `docs/dev/*refactor*`,
  `docs/dev/storybook-hardening-plan.md`, and
  `docs/dev/ui-extraction-opportunities.md`.

## Findings

- `README.md:14` lists shared packages but omits `@runsheet/builder` and
  `@runsheet/i18n2`.
- `docs/ai/ENTRYPOINTS.md:10` omits `apps/web` and newer package context.
- `docs/dev/operating-manual.md:45` says the worker runs domain event relay and
  outbox drains, while current runtime is push-only and relay is inactive.
- `docs/pubsub-migration.md:82` correctly says domain events are inactive and
  relay is not started.
- `infra/README.md:5` says Cloud Run service stacks and deploy workflows are
  pending, which conflicts with current repo files.
- Existing dashboard refactor docs contain useful implementation-status notes
  but are now partially historical.

## Refactor Opportunities

### Align Worker Async Documentation

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Agent/operator accuracy
- **Type:** Documentation cleanup
- **Files:** `README.md`, `docs/dev/operating-manual.md`,
  `docs/dev/async-jobs-and-events.md`, `docs/pubsub-migration.md`
- **Problem:** Docs disagree about whether the domain-event relay runs.
- **Recommendation:** Make quickstart/canonical docs match current runtime:
  email/billing are push-only; over-limit remains scheduled; domain-event relay
  code is dormant/inactive.
- **Steps:** Update package/app descriptions; remove stale env flag references;
  cross-link pubsub migration doc.
- **Risks:** Future relay activation will need docs again.
- **Verify:** `rg "DOMAIN_EVENTS_RELAY|domain event relay" README.md docs`.

### Refresh Infra Status Docs

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Operational clarity
- **Type:** Documentation cleanup
- **Files:** `infra/README.md`, `infra/docs/terraform-terragrunt.md`,
  `infra/docs/ci-cd.md`
- **Problem:** Infra docs describe Cloud Run/deploy work as pending.
- **Recommendation:** Update status to reflect existing Cloud Run stacks and
  workflows, while keeping placeholders and deferred hardening clear.
- **Steps:** Replace stale status sections; link current workflow files.
- **Risks:** None.
- **Verify:** Docs review.

### Update Workspace Inventory

- **Severity:** Low
- **Effort:** Small
- **Impact:** Agent accuracy
- **Type:** Documentation cleanup
- **Files:** `README.md`, `docs/ai/ENTRYPOINTS.md`,
  `docs/dev/operating-manual.md`
- **Problem:** App/package lists are not fully current.
- **Recommendation:** Include `apps/web`, `@runsheet/builder`, and
  `@runsheet/i18n2` where orientation docs list the workspace.
- **Steps:** Update lists; note `i18n` dashboard vs `i18n2` web split.
- **Risks:** None.
- **Verify:** Compare to `pnpm-workspace.yaml` and package manifests.

### Mark Historical Refactor Docs As Historical Where Needed

- **Severity:** Low
- **Effort:** Small
- **Impact:** Planning clarity
- **Type:** Documentation cleanup
- **Files:** `docs/dev/dashboard-frontend-refactor-opportunities.md`,
  `docs/dev/ui-extraction-opportunities.md`,
  `docs/dev/storybook-hardening-plan.md`
- **Problem:** These docs are useful but some counts and recommendations predate
  current file structure.
- **Recommendation:** Add a short note pointing readers to this audit for the
  latest global plan, without deleting historical implementation notes.
- **Steps:** Add status note; avoid editing detailed history.
- **Risks:** Too much churn in historical docs can obscure what landed.
- **Verify:** Docs review.

## Dead Code / Unused Exports

Docs are ignored by Knip. Documentation dead-code is stale content, not unused
exports.

## Dependency Review

No docs dependencies.

## Security Notes

Docs should not include real secrets, live credentials, or raw tokens. Keep
placeholder values clearly marked.

## Performance Notes

No performance impact.

## Test Coverage Gaps

Docs consistency is checked only indirectly. Use `rg` and review rather than new
test scripts unless drift becomes frequent.

## Recommended Order

1. Align worker async docs.
2. Refresh infra status docs.
3. Update workspace inventory.
4. Mark older refactor docs as historical.

