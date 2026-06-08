# Web Refactor Plan

## Current Structure

- `apps/web` is a TanStack Start static marketing site.
- Routes live under `apps/web/src/routes`.
- Site content and SEO helpers live under `apps/web/src/lib` and
  `apps/web/src/config`.
- Locale messages come from `@runsheet/i18n2`.
- `apps/web/scripts/emit-pages-assets.mjs` emits Cloudflare Pages static assets
  after `vite build`.

## Findings

- `apps/web/src/server.ts` wraps the default TanStack Start server entry in
  `paraglideMiddleware` for request-locale resolution.
- `apps/web/src/components/site/EarlyAccessForm.tsx:21` exports
  `EarlyAccessPayload`, and Knip reports that type unused.
- The early-access form explicitly states no endpoint exists and nothing is
  persisted.
- `apps/web/src/components/site/HeroDashboardMockup.tsx` is one of the larger
  web files at 334 LOC, but no duplication signal was found.
- `apps/web/scripts/emit-pages-assets.mjs` reads public build-time env via
  `process.env`, which is appropriate for a post-build script.

## Refactor Opportunities

### Remove Unused EarlyAccessPayload Export

- **Severity:** Low
- **Effort:** Small
- **Impact:** Maintainability
- **Type:** Dead-code cleanup
- **Files:** `apps/web/src/components/site/EarlyAccessForm.tsx`
- **Problem:** The exported `EarlyAccessPayload` type has no importers.
- **Recommendation:** Make it local or remove the named type if the inline object
  is clear.
- **Steps:** Unexport or inline the type; rerun Knip.
- **Risks:** None if no importers exist.
- **Verify:** `pnpm knip`, `pnpm --filter @runsheet/web typecheck`.

### Keep Marketing Form Honest Until Product Spec Exists

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Product clarity
- **Type:** Scope control
- **Files:** `apps/web/src/components/site/EarlyAccessForm.tsx`,
  `docs/product/*`
- **Problem:** The form captures a payload in memory only and shows success
  without persistence.
- **Recommendation:** Do not add API calls, storage, or analytics payload
  persistence without a product/spec decision.
- **Steps:** Keep comments and copy accurate; if persistence is requested, write
  a focused spec first.
- **Risks:** A quick endpoint could accidentally collect email addresses without
  consent/storage policy.
- **Verify:** Code review and product docs.

### Review Hero Mockup Only When Visual Requirements Change

- **Severity:** Low
- **Effort:** Medium
- **Impact:** Maintainability/performance
- **Type:** Defer
- **Files:** `apps/web/src/components/site/HeroDashboardMockup.tsx`
- **Problem:** The hero mockup is large but currently isolated.
- **Recommendation:** Do not split for size alone. Revisit if it gains
  interactivity, duplicated sections, or measurable bundle/performance cost.
- **Steps:** None now; measure before changing.
- **Risks:** Splitting without need can make the hero harder to edit.
- **Verify:** Web build and preview when changed.

## Dead Code / Unused Exports

- `EarlyAccessPayload` at
  `apps/web/src/components/site/EarlyAccessForm.tsx:21`.

## Dependency Review

The web app has a lean dependency set: React, TanStack Router/Start, `@runsheet/ui`,
and `@runsheet/i18n2`. No unused dependency was reported by Knip.

## Security Notes

No secret handling was observed in the web app. Env reads are public build-time
values and post-build asset script values.

## Performance Notes

The web app is static and small. Measure before splitting the hero mockup; avoid
premature optimization.

## Test Coverage Gaps

Existing tests cover SEO/i18n helpers and button rendering. Add tests only for
new pure helpers or route metadata rules.

## Recommended Order

1. Remove the unused exported type.
2. Keep early access frontend-only until product behavior is specified.
3. Revisit hero/component splits only after a measured issue or design change.

