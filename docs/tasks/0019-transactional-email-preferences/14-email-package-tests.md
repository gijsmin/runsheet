# 14. Email Package Tests

## Objective

Add email package and related catalog tests for stable email type parsing
and footer link rendering.

## Dependencies

- Task 02.
- Task 08.

## Files Likely Touched

- `packages/email/src/template-key.test.ts`
- `packages/email/src/render.test.ts`
- `packages/email/src/layout/*.test.ts` if layout tests are introduced.
- `apps/api/src/modules/email/preferences/catalog.test.ts` if catalog
  remains API-side.

## Steps

1. Cover stable type derivation for dotted names. If the helper lives in
   API code, keep the parser tests there and do not duplicate logic.
2. Add or update render tests for footer links.
3. Confirm mandatory email render output includes manage-preferences but
   not unsubscribe.
4. Confirm workspace invitation render output has no unsubscribe.
5. Confirm configurable email with user recipient includes unsubscribe.
6. Confirm manage-preferences link uses
   `/workspaces?account=notifications`.
7. Keep HTML and plain-text outputs aligned.

## Tests

Run:

- `pnpm --filter @runsheet/email test`

Optional when link layout changes are visually meaningful:

- `pnpm --filter @runsheet/email visual`

## Acceptance Criteria

- Footer rules are regression-covered.
- Dotted stable type parsing is covered in the package or API owner
  where the helper lives.
- Mandatory emails never render unsubscribe links.

## Non-Goals

- API route tests.
- Dashboard tests.
- Adding new templates.
