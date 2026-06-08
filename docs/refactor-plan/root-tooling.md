# Root Tooling Refactor Plan

## Current Structure

- Root scripts live in `package.json`.
- Turbo tasks live in `turbo.json`.
- Biome config lives in `biome.json`.
- Knip config lives in `knip.json`.
- Repo-specific checks live under `scripts/*.mjs`.
- TypeScript shared config lives under `packages/tsconfig`.

## Findings

- `package.json:45` defines full `pnpm verify`.
- `package.json:46` defines `pnpm verify:fast` as source-boundaries plus Turbo
  typecheck/lint.
- `turbo.json:28` makes generic `typecheck` depend on upstream `^build`.
- `turbo.json:131` gives `@runsheet/i18n2#build` generated Paraglide outputs.
- `biome.json:69` makes `noExplicitAny` an error and line 83 makes non-null
  assertions an error.
- `biome.json:25` excludes all `public` directories and line 32 excludes
  generated Paraglide.
- `knip.json:3` ignores docs and API generated output.
- `scripts/check-source-boundaries.mjs:139` reports the source scan count.

## Refactor Opportunities

### Make Knip Blocking

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Maintainability
- **Type:** Tooling hardening
- **Files:** `package.json`, `.github/workflows/ci.yml`, `knip.json`
- **Problem:** `pnpm knip` currently finds dead exports but CI allows failure.
- **Recommendation:** Clean current output, then make CI fail on future output.
- **Steps:** See `dead-code.md`; remove `continue-on-error`; keep intentional
  ignores explicit.
- **Risks:** Knip can require maintenance after generated/tooling changes.
- **Verify:** `pnpm knip`.

### Review Turbo Typecheck Dependency Cost

- **Severity:** Low
- **Effort:** Medium
- **Impact:** Developer speed
- **Type:** Tooling performance
- **Files:** `turbo.json`, `packages/i18n2/package.json`
- **Problem:** Generic typecheck depends on upstream builds, which may slow
  local checks. Some dependency is required for generated `i18n2` output.
- **Recommendation:** Measure before changing. If slow, narrow build dependency
  to packages that truly need generated outputs.
- **Steps:** Compare cold/warm `pnpm typecheck` timings; inspect Turbo graph;
  adjust only with evidence.
- **Risks:** Removing build dependencies can break generated package consumers.
- **Verify:** `pnpm typecheck`, `pnpm --filter @runsheet/web typecheck`.

### Add Public Asset Formatting/Linting Strategy If Needed

- **Severity:** Low
- **Effort:** Small
- **Impact:** Tooling clarity
- **Type:** Guardrail
- **Files:** `biome.json`, `apps/dashboard/public`, `apps/web/public`
- **Problem:** Biome excludes `**/public`, so static files are outside normal
  formatting/linting.
- **Recommendation:** Leave as-is unless public assets become hand-authored
  JSON/HTML/JS. Add targeted checks then, not a broad inclusion now.
- **Steps:** No change now; document if static assets grow.
- **Risks:** Including public assets can format third-party/generated files.
- **Verify:** Biome check after any config change.

### Extend Source Boundaries Only For Observed Violations

- **Severity:** Low
- **Effort:** Small
- **Impact:** Architecture hygiene
- **Type:** Guardrail
- **Files:** `scripts/check-source-boundaries.mjs`
- **Problem:** Existing checks cover dashboard GraphQL imports, direct activity
  writes, and `getDb()` calls. More checks are tempting but can get noisy.
- **Recommendation:** Add checks only after a real violation appears or a new
  convention becomes important.
- **Steps:** Keep script dependency-free; add targeted regex/path check with a
  short error message.
- **Risks:** Over-broad regexes can block valid code.
- **Verify:** `pnpm check:source-boundaries`.

## Dead Code / Unused Exports

Root-level dead files are `.codex/hooks/biome-format.mjs`,
`.codex/hooks/block-dangerous-bash.mjs`, and
`.codex/hooks/enforce-agent-scope.mjs` per Knip.

## Dependency Review

Root dev deps are Biome, Knip, Terraform, and Turbo. No removal recommended.
`terraform` is ignored by Knip because it is used as a binary/tooling dep.

## Security Notes

Tooling should continue to avoid reading real env files. Agent hooks are
Claude-only per docs; stale `.codex/hooks` should be removed or wired into an
active Codex mechanism.

## Performance Notes

Potential tooling performance work is Turbo typecheck dependency measurement.

## Test Coverage Gaps

No tests for root scripts beyond running them. Keep scripts dependency-free and
covered by CI invocation.

## Recommended Order

1. Remove stale `.codex/hooks` or wire them intentionally.
2. Clean Knip output.
3. Make Knip blocking.
4. Measure Turbo typecheck before changing graph dependencies.

