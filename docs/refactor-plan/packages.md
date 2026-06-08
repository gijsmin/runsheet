# Packages Refactor Plan

## Current Structure

- Shared packages live under `packages/*`.
- Most internal packages export through `src/index.ts`.
- `packages/builder` owns Node/Docker bundling helpers.
- `packages/config` owns env loading/parsing primitives.
- `packages/events` owns domain-event schemas and publishing.
- `packages/pubsub` owns topic contracts, envelope logic, and GCP provider.
- `packages/billing` and `packages/email` own provider/runtime logic for their
  domains.

## Findings

- `packages/builder/src/package-external.ts:45` bundles workspace packages but
  externalizes third-party imports.
- `packages/builder/src/node-bundle.ts:45` uploads Sentry sourcemaps only when
  `SENTRY_AUTH_TOKEN` is present.
- `packages/pubsub/src/registry.ts:20` contains 5 topic contracts, including
  handled, illustrative, and future-only topics.
- `packages/events/src/index.ts` has a narrow export surface.
- `packages/validation/src/index.ts` is a large barrel and Knip reports many
  unused exports from it and its submodules.
- `README.md:14` omits `@runsheet/builder` and `@runsheet/i18n2` from the
  package list.

## Refactor Opportunities

### Document Runtime Dependency Placement

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Build reliability
- **Type:** Documentation/tooling
- **Files:** `packages/builder/src/package-external.ts`,
  `apps/api/Dockerfile`, `apps/worker/Dockerfile`, `knip.json`
- **Problem:** App package dependencies look duplicated because Docker bundles
  workspace code and hoists external runtime deps.
- **Recommendation:** Add a short dependency-placement note before pruning
  ignored dependencies from API/worker manifests.
- **Steps:** Document builder externalization; audit one ignored dependency at a
  time with Docker build; update Knip ignores only after proof.
- **Risks:** Moving deps to shared packages only can break dist runtime
  resolution.
- **Verify:** API/worker Docker builds and production-smoke.

### Keep Topic Registry But Mark Future-Only Clearly

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Operational clarity
- **Type:** Contract cleanup
- **Files:** `packages/pubsub/src/registry.ts`,
  `scripts/check-pubsub-registry-sync.mjs`, `docs/pubsub-migration.md`
- **Problem:** The registry contains live, illustrative, and future-only topics.
- **Recommendation:** Keep the central registry, but ensure future-only topics
  are visibly excluded from live expectations and runbooks.
- **Steps:** Keep `DeliveryPolicy.FutureOnly`; reference it in docs; avoid
  adding Terraform/handler expectations for future-only commands.
- **Risks:** Removing future contracts may lose useful migration context.
- **Verify:** `pnpm check:pubsub-sync`, pubsub tests.

### Refresh Package Inventory Docs

- **Severity:** Low
- **Effort:** Small
- **Impact:** Agent accuracy
- **Type:** Documentation
- **Files:** `README.md`, `docs/ai/ENTRYPOINTS.md`,
  `docs/dev/operating-manual.md`
- **Problem:** Some package lists omit `@runsheet/builder`, `@runsheet/i18n2`,
  and in one place `apps/web`.
- **Recommendation:** Update orientation docs so agents and humans see the real
  workspace shape.
- **Steps:** Update package/app lists; note `i18n` vs `i18n2` split; keep docs
  consistent with `pnpm-workspace.yaml`.
- **Risks:** None.
- **Verify:** Docs review.

## Dead Code / Unused Exports

Most package dead-code findings are in `packages/validation` and
`packages/database`; see their area files. No unused exports were reported for
`packages/events`, `packages/pubsub`, `packages/builder`, or `packages/observability`.

## Dependency Review

Shared package dependencies are generally focused. The main review item is not
package-local unused deps, but app-level runtime dependency placement caused by
externalized bundles.

## Security Notes

`packages/config` is the only shared package expected to support env parsing and
root `.env` loading. Shared packages should not start reading secrets directly.

## Performance Notes

`packages/builder` affects build/deploy time. `packages/pubsub` and
`packages/events` are small; no performance refactor is recommended without
runtime evidence.

## Test Coverage Gaps

No broad package test gap was found. Add package tests only when trimming exports
touches behavior or when topic contracts change.

## Recommended Order

1. Update package inventory docs.
2. Clean validation/database public exports.
3. Audit app dependency ignores against Docker builds.
4. Keep pubsub registry sync check in CI.

