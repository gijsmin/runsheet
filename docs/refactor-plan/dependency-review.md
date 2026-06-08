# Dependency Review Refactor Plan

## Current Structure

- Workspace packages are declared by `pnpm-workspace.yaml`.
- Root `package.json` owns monorepo tools only.
- App and package manifests own runtime/dev dependencies per workspace.
- `@runsheet/builder` bundles workspace packages and leaves third-party packages
  external for Node services.
- Dockerfiles use `pnpm deploy --prod --legacy --config.node-linker=hoisted` for
  API and worker runtime node_modules.

## Findings

- `pnpm-workspace.yaml:4` sets `minimumReleaseAge: 0`.
- `pnpm-workspace.yaml:5` explicitly allows selected build scripts and blocks
  `protobufjs`.
- `knip.json:18` and line 44 ignore many API/worker dependencies.
- `packages/builder/src/package-external.ts:45` externalizes non-workspace
  imports.
- `apps/api/Dockerfile` and `apps/worker/Dockerfile` document why hoisting is
  needed for external runtime dependencies.
- Knip did not report unused dependencies in the current run.

## Refactor Opportunities

### Audit Ignored API/Worker Dependencies Against Docker Bundles

- **Severity:** Medium
- **Effort:** Medium
- **Impact:** Build reliability
- **Type:** Dependency cleanup
- **Files:** `apps/api/package.json`, `apps/worker/package.json`, `knip.json`,
  `packages/builder/src/package-external.ts`, Dockerfiles
- **Problem:** Large ignore lists make it hard to know which direct app
  dependencies are truly required.
- **Recommendation:** Audit one dependency family at a time with Docker builds,
  not just local TypeScript.
- **Steps:** Pick a family such as OpenTelemetry; inspect actual imports; move or
  keep dependency; build Docker image; update Knip ignore.
- **Risks:** Runtime external resolution can fail only after bundling.
- **Verify:** API/worker Docker build and production-smoke.

### Consider A Nonzero Minimum Release Age

- **Severity:** Low
- **Effort:** Small
- **Impact:** Supply-chain hygiene
- **Type:** Package-manager policy
- **Files:** `pnpm-workspace.yaml`
- **Problem:** `minimumReleaseAge` is 0, so brand-new package versions are
  installable immediately.
- **Recommendation:** Consider a small nonzero delay only if it fits the team's
  upgrade workflow. Do not change during refactor cleanup unless accepted.
- **Steps:** Discuss policy; test install behavior; document exception process.
- **Risks:** Can block urgent security or compatibility updates.
- **Verify:** `pnpm install --frozen-lockfile` in CI.

### Keep Build Script Allowlist Explicit

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Supply-chain safety
- **Type:** Guardrail
- **Files:** `pnpm-workspace.yaml`
- **Problem:** Native/build-script deps require explicit allowlist.
- **Recommendation:** Keep allowlist minimal and reviewed when adding deps.
- **Steps:** For any new package needing postinstall/build, document why in PR.
- **Risks:** Overly broad allowlist increases supply-chain risk.
- **Verify:** `pnpm install`.

## Dead Code / Unused Exports

No unused dependencies were reported. Dead exports are covered in `dead-code.md`.

## Dependency Review

Current dependency review focus:

- Preserve app-level deps required by externalized Docker bundles.
- Keep shared package deps focused (`@runsheet/database`: Drizzle/Postgres,
  `@runsheet/validation`: Zod, `@runsheet/pubsub`: GCP PubSub/Fastify/Zod).
- Avoid adding new libraries for refactor-only work.

## Security Notes

The Cloud SQL proxy curl step is covered in `ci-cd.md`. Package-manager security
policy is the `minimumReleaseAge` and build-script allowlist question.

## Performance Notes

Dependency graph affects Docker image size and cold starts. Measure image size
before broad dependency movement.

## Test Coverage Gaps

Dependency cleanup needs Docker/production-smoke verification, not unit tests.

## Recommended Order

1. Do not change deps during export cleanup.
2. Audit ignored dependencies family-by-family.
3. Consider `minimumReleaseAge` policy separately.
4. Keep build-script allowlist explicit.

