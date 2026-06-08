# UI Refactor Plan

## Current Structure

- `packages/ui/src/components/ui/*` contains low-level primitives.
- `packages/ui/src/components/feedback`, `forms`, `data-display`, and `layout`
  contain shared higher-level primitives with strict Storybook coverage.
- `packages/ui/src/data-table` owns the generic data table system and related
  pure helper tests.
- Dashboard domain wrappers live in `apps/dashboard`, not `packages/ui`.

## Findings

- `scripts/storybook-coverage.config.mjs:2` makes UI component scopes strict.
- Strict Storybook coverage currently passes for feedback, forms, data-display,
  and layout.
- `packages/ui/src/components/ui/sidebar.tsx` is large at 577 LOC but is a
  cohesive primitive family.
- `packages/ui/src/components/forms/datepicker.tsx` is large at 510 LOC and
  supports single/range modes plus optional time inputs.
- `packages/ui/src/data-table/lib/*` has focused pure tests for grouping,
  render plans, virtual row styles, mobile row classes, and virtualization.
- No direct `packages/ui` extraction candidates were found in the current scan.

## Refactor Opportunities

### Split DatePicker Internals Only When Touched

- **Severity:** Low
- **Effort:** Medium
- **Impact:** Maintainability
- **Type:** Local package split
- **Files:** `packages/ui/src/components/forms/datepicker.tsx`
- **Problem:** DatePicker is large and combines mode rendering, time helpers,
  and value formatting.
- **Recommendation:** Do not split solely for size. When changing date/time
  behavior, move time-input helpers or value formatting into sibling internals.
- **Steps:** Identify touched concern; extract private helper file; preserve
  public export path; keep stories updated.
- **Risks:** Public API churn would ripple through dashboard forms.
- **Verify:** `pnpm --filter @runsheet/ui test`, `pnpm check:storybook-coverage`.

### Keep Sidebar As Primitive Family

- **Severity:** Low
- **Effort:** Medium
- **Impact:** Maintainability
- **Type:** Defer
- **Files:** `packages/ui/src/components/ui/sidebar.tsx`
- **Problem:** Sidebar is the largest UI file but appears cohesive.
- **Recommendation:** Avoid splitting unless a real change requires it. If
  touched, split private section/group/menu pieces while keeping exports stable.
- **Steps:** No immediate change; refactor only alongside behavior or story work.
- **Risks:** Splitting shadcn-like primitives can create import churn.
- **Verify:** UI typecheck and dashboard shell smoke.

### Keep Dashboard Domain Wrappers Out Of UI

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Architecture hygiene
- **Type:** Boundary guardrail
- **Files:** `apps/dashboard/src/modules/*/components/*`,
  `packages/ui/src/components/*`
- **Problem:** Many dashboard components look visually reusable but carry domain
  semantics, router state, i18n, or GraphQL-adjacent data.
- **Recommendation:** Keep them in dashboard until a second non-dashboard
  consumer exists and the primitive can stay domain-neutral.
- **Steps:** Use Storybook to improve dashboard components locally; promote only
  with concrete second-consumer evidence.
- **Risks:** Premature promotion makes `packages/ui` domain-aware.
- **Verify:** Import-boundary review and Storybook coverage.

## Dead Code / Unused Exports

No `packages/ui` unused exports were reported by Knip. Dashboard UI dead exports
are covered in `dashboard.md`.

## Dependency Review

UI dependencies are appropriate for the current component set: Base UI,
date-fns, react-day-picker, lucide, motion, Tailwind helpers, and React peers.
No removal recommended.

## Security Notes

No secret or token handling belongs in `packages/ui`; keep it pure UI.

## Performance Notes

Data table virtualization helper tests are already present. For UI primitives,
measure user-facing issues before changing internals.

## Test Coverage Gaps

Strict UI Storybook coverage is green. Add tests only for pure helpers extracted
from DatePicker/sidebar/data-table changes.

## Recommended Order

1. Leave `packages/ui` stable during app refactor cleanup.
2. Split DatePicker/sidebar only when touching their behavior.
3. Improve dashboard-local stories before considering UI promotion.

