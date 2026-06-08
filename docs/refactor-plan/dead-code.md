# Dead Code Refactor Plan

## Current Structure

- Dead-code scanning is configured by `knip.json`.
- Root script `package.json:31` runs `VITE_API_URL=https://api.example.invalid knip`.
- CI runs the scan at `.github/workflows/ci.yml:43` but allows failure.

## Findings

`pnpm knip` currently reports:

- 3 unused files.
- 51 unused exports.
- 46 unused exported types.

The results are concentrated in `.codex/hooks`, dashboard helper barrels/mocks,
`packages/validation`, and `packages/database` repository type exports.

## Refactor Opportunities

### Remove Or Rewire Unused Codex Hook Files

- **Severity:** Low
- **Effort:** Small
- **Impact:** Tooling clarity
- **Type:** Dead-code cleanup
- **Files:** `.codex/hooks/biome-format.mjs`,
  `.codex/hooks/block-dangerous-bash.mjs`,
  `.codex/hooks/enforce-agent-scope.mjs`
- **Problem:** Knip reports these files as unused.
- **Recommendation:** Remove them if Codex does not execute them, or add the
  correct entrypoint only if the current client actually supports it.
- **Steps:** Confirm no local tool references; delete or configure; rerun Knip.
- **Risks:** Removing a hook someone expected informally could surprise them;
  docs say Claude hooks do not apply to Codex.
- **Verify:** `pnpm knip`, `pnpm ai:check` if agent/hook docs change.

### Clean Dashboard Exports

- **Severity:** Medium
- **Effort:** Medium
- **Impact:** Maintainability
- **Type:** Export cleanup
- **Files:** `apps/dashboard/src/components/inline-edit/index.ts`,
  `apps/dashboard/src/modules/attendees/lib/*`,
  `apps/dashboard/src/modules/items/lib/item-command-input.ts`,
  `apps/dashboard/src/modules/workspaces/activity/lib/*`
- **Problem:** Dashboard has many unused exported functions/types.
- **Recommendation:** Remove barrel exports first, then localize unused module
  types/constants.
- **Steps:** Process per module; ensure stories do not import removed symbols;
  rerun Knip.
- **Risks:** Some exports may be for planned stories; current code should win.
- **Verify:** `pnpm knip`, dashboard typecheck.

### Clean Validation Public Surface

- **Severity:** Medium
- **Effort:** Medium
- **Impact:** Maintainability
- **Type:** Export cleanup
- **Files:** `packages/validation/src/index.ts`,
  `packages/validation/src/attendees*`,
  `packages/validation/src/guestlists*`,
  `packages/validation/src/items*`
- **Problem:** Validation exports many schemas/helpers with no current importers.
- **Recommendation:** Make internal composition schemas local where possible.
- **Steps:** See `validation.md`.
- **Risks:** API and dashboard share this package; check both before removal.
- **Verify:** `pnpm --filter @runsheet/validation test`, `pnpm knip`.

### Clean Repository Type Exports

- **Severity:** Medium
- **Effort:** Medium
- **Impact:** Maintainability
- **Type:** Export cleanup
- **Files:** `packages/database/src/repositories/*.repo.ts`,
  `packages/database/src/repositories/index.ts`
- **Problem:** Several repository input/result types are exported but unused.
- **Recommendation:** Keep public repository factory types, localize one-off
  argument/result types.
- **Steps:** See `database.md`.
- **Risks:** Tests may import types; verify before changing.
- **Verify:** Database typecheck and Knip.

## Dead Code / Unused Exports

Key reported items by area:

- Root: `.codex/hooks/*.mjs`.
- API: `CUSTOM_FIELD_AUDIT_ACTIVITY_TYPE`, `OAuthSessionResult`, API test helper
  exports.
- Dashboard: inline-edit exports, attendee assigned-item mocks, attendee/item
  helper exports, partner filter exports, activity/billing helper exports.
- Web: `EarlyAccessPayload`.
- Database: `statusOrderValue` and repository exported types.
- Validation: attendee/custom-field/guestlist/item schemas and helper exports.

## Dependency Review

Knip did not report unused dependencies in this run. Dependency cleanup should
follow `dependency-review.md`, not this file.

## Security Notes

Removing dead code lowers accidental surface area, especially for hooks and
validation exports. No direct security bug was identified in the dead-code list.

## Performance Notes

Dead-code cleanup may reduce bundle/typecheck noise slightly, but performance is
not the main driver.

## Test Coverage Gaps

No tests are needed for pure export removals unless behavior changes. Use
typecheck and Knip as verification.

## Recommended Order

1. Root unused hook files.
2. Dashboard unused barrels/mocks.
3. Web exported type.
4. Database unused helper/type exports.
5. Validation barrel cleanup.
6. Make Knip blocking in CI.

