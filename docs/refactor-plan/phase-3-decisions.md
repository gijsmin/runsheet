# Phase 3 Package Consolidation Decisions

Source priority: `claude-prioritized-roadmap.md` Phase 3, then the Claude
review, missed-opportunities, validation matrix, and remaining area docs.

## Completed

- Recorded the i18n direction in
  `docs/adr/0001-i18n-package-direction.md`.
- Updated orientation docs to clarify that `@runsheet/i18n` is the
  dashboard/API-adjacent/email English-only translator and `@runsheet/i18n2` is
  the Paraglide marketing-site localization package.

## Deferred

### Email and Billing Outbox Engine Deduplication

Status: deferred to a dedicated reliability refactor.

Evidence from `claude-missed-opportunities.md` shows real duplication between
`packages/email/src/worker/*` and `packages/billing/src/outbox/*`, including the
worker lifecycle, claim/drain flow, by-id trigger handling, and backoff strategy.
The same source also marks the area reliability-critical and recommends
migrating one domain at a time behind integration tests.

This phase made no outbox runtime changes. A safe implementation should be split
into its own work item that first migrates one domain to shared plain functions,
then runs the email outbox tests, billing outbox tests, and
`pnpm check:pubsub-sync` before touching the second domain.

### Dashboard Error Maps on Backend Codes

Status: deferred until backend error codes are specified.

The dashboard still has message-only branches in:

- `apps/dashboard/src/modules/events/lib/event-membership-error-map.ts`
- `apps/dashboard/src/modules/workspaces/roles/lib/role-error-map.ts`
- `apps/dashboard/src/modules/workspaces/members/lib/member-error-map.ts`

Changing those maps safely requires stable backend error codes for the
message-only cases. This phase did not invent new API codes or change public
error behavior. That work should be sequenced behind a small API/dashboard spec.

### Attendee Assigned-Items Split

Status: deferred until the assigned-items surfaces are next touched for behavior
or UI work.

The roadmap explicitly calls this opportunistic. Splitting those components in a
package-consolidation phase would create review churn without reducing current
risk.

### API and Worker Phantom Dependency Audit

Status: documented, no manifest pruning in this phase.

The app manifests intentionally interact with the Node bundle externalization
used by the API and worker Docker builds. Removing ignored dependencies without
Docker and smoke verification can break runtime module resolution after bundling.

Future dependency cleanup should audit one dependency family at a time:

1. Inspect direct imports in the app and owning packages.
2. Remove or move exactly one dependency family.
3. Run `pnpm install --frozen-lockfile`.
4. Build the affected Docker image.
5. Boot the image and probe API `/readiness` or worker `/ready` as applicable.
6. Update `knip.json` only after runtime proof.
