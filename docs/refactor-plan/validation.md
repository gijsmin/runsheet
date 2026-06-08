# Validation Refactor Plan

## Current Structure

- `packages/validation/src/index.ts` is the public barrel for portable Zod
  schemas, constants, and types.
- Domain files live under `packages/validation/src/{attendees,events,guestlists,items,partners,workspace}.ts`
  and subfolders for larger domains.
- The package exports `z` from `zod` for consumers.
- Validation must stay portable: no API/server-only imports and no DB imports.

## Findings

- `packages/validation/src/index.ts` is about 240 LOC and re-exports many
  schemas/types.
- Knip reports unused exports in attendee, custom-field, event-date, guestlist,
  and item validation modules.
- `packages/validation` has focused unit tests for current validation behavior.
- The package dependency set is only `zod`.

## Refactor Opportunities

### Trim Public Validation Barrel

- **Severity:** Medium
- **Effort:** Medium
- **Impact:** Maintainability
- **Type:** Export cleanup
- **Files:** `packages/validation/src/index.ts`,
  `packages/validation/src/attendees.ts`,
  `packages/validation/src/guestlists/custom-fields.ts`,
  `packages/validation/src/items.ts`
- **Problem:** Many exported schemas/constants have no importers.
- **Recommendation:** Remove public exports that are not consumed. Keep internal
  schemas local to their domain files if still used for composition.
- **Steps:** Process Knip list by domain; preserve exported inputs used by API
  resolvers or dashboard forms; rerun typecheck and validation tests.
- **Risks:** Removing an export that an upcoming task expects can cause churn,
  but current import graph should win.
- **Verify:** `pnpm --filter @runsheet/validation test`, `pnpm knip`.

### Keep Portable Constants In Validation Only When Shared

- **Severity:** Low
- **Effort:** Small
- **Impact:** Architecture hygiene
- **Type:** Boundary cleanup
- **Files:** `packages/validation/src/*`,
  `apps/dashboard/src/modules/*/lib/*`,
  `apps/api/src/modules/*`
- **Problem:** Some constants may be exported from validation even when only one
  app/domain uses them.
- **Recommendation:** Keep constants in validation only when both API and
  dashboard need the same portable rule. Otherwise keep them local.
- **Steps:** For each Knip-reported constant, decide local vs shared by importers.
- **Risks:** Moving too much local can duplicate validation rules.
- **Verify:** API/dashboard typecheck and validation tests.

### Avoid DB Enum Duplication

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Correctness
- **Type:** Guardrail
- **Files:** `packages/validation/src/*`,
  `packages/database/src/enums/*`
- **Problem:** Validation should not redefine persisted finite states that belong
  to the database package.
- **Recommendation:** Keep portable input option arrays only when they represent
  form/API input validation; persisted DB enum ownership stays in
  `@runsheet/database`.
- **Steps:** Review new validation exports during future schema work.
- **Risks:** Importing database into validation would create wrong package
  direction.
- **Verify:** `pnpm check:source-boundaries`, package typecheck.

## Dead Code / Unused Exports

Knip reports unused validation exports including:

- attendee custom-field schemas and email/relation schemas.
- custom-field key/option constants and schemas.
- item date/guestlist/id schemas and item validation helpers.
- `AssignItemApprovalIntent` type.

## Dependency Review

The package only depends on `zod`. No dependency cleanup recommended.

## Security Notes

Validation is an input-safety layer, but authorization must remain in API
resolvers/routes. Do not encode permission decisions in validation schemas.

## Performance Notes

No validation performance issue was observed. Keep schemas simple and local.

## Test Coverage Gaps

Existing tests are sufficient for current behavior. When removing exports, tests
do not need changes unless behavior changes.

## Recommended Order

1. Remove unused exported validation symbols by domain.
2. Keep only genuinely shared portable constants public.
3. Rerun Knip and package tests.

