# packages/ui

Area type: frontend
Tracked source files: 104

## Validation Commands

- `pnpm --filter @runsheet/ui lint`
- `pnpm --filter @runsheet/ui typecheck`
- `pnpm --filter @runsheet/ui test`
- `pnpm check:storybook-boundaries when Storybook files change`

## Source Files

### Components and pages

- [ ] src/components/data-display/image-placeholder.tsx
- [ ] src/components/data-display/payment-card-brand-icon.tsx
- [ ] src/components/data-display/seeded-avatar.tsx
- [ ] src/components/data-display/status-badge.tsx
- [ ] src/components/data-display/status-circle.tsx
- [ ] src/components/feedback/alert-message.tsx
- [ ] src/components/feedback/confirm-dialog.tsx
- [ ] src/components/feedback/empty-state-card.tsx
- [ ] src/components/feedback/error-state.tsx
- [ ] src/components/feedback/pending-state.tsx
- [ ] src/components/forms/colorpicker.tsx
- [ ] src/components/forms/datepicker.tsx
- [ ] src/components/layout/settings-panel.tsx
- [ ] src/components/layout/workspace-topbar.tsx
- [ ] src/components/layout/workspace.tsx
- [ ] src/components/ui/accordion.tsx
- [ ] src/components/ui/avatar.tsx
- [ ] src/components/ui/badge.tsx
- [ ] src/components/ui/breadcrumb.tsx
- [ ] src/components/ui/button.tsx
- [ ] src/components/ui/calendar.tsx
- [ ] src/components/ui/card.tsx
- [ ] src/components/ui/checkbox.tsx
- [ ] src/components/ui/combobox.tsx
- [ ] src/components/ui/dialog.tsx
- [ ] src/components/ui/dropdown-menu.tsx
- [ ] src/components/ui/empty.tsx
- [ ] src/components/ui/field.tsx
- [ ] src/components/ui/input-group.tsx
- [ ] src/components/ui/input.tsx
- [ ] src/components/ui/kbd.tsx
- [ ] src/components/ui/label.tsx
- [ ] src/components/ui/popover.tsx
- [ ] src/components/ui/progress.tsx
- [ ] src/components/ui/select.tsx
- [ ] src/components/ui/separator.tsx
- [ ] src/components/ui/sheet.tsx
- [ ] src/components/ui/sidebar.tsx
- [ ] src/components/ui/skeleton.tsx
- [ ] src/components/ui/spinner.tsx
- [ ] src/components/ui/switch.tsx
- [ ] src/components/ui/table.tsx
- [ ] src/components/ui/tabs.tsx
- [ ] src/components/ui/textarea.tsx
- [ ] src/components/ui/tooltip.tsx
- [ ] src/data-table/components/data-table-active-filters.tsx
- [ ] src/data-table/components/data-table-context.tsx
- [ ] src/data-table/components/data-table-empty.tsx
- [ ] src/data-table/components/data-table-error.tsx
- [ ] src/data-table/components/data-table-group.tsx
- [ ] src/data-table/components/data-table-load-more.tsx
- [ ] src/data-table/components/data-table-loading.tsx
- [ ] src/data-table/components/data-table-page-pagination.tsx
- [ ] src/data-table/components/data-table-skeleton.tsx
- [ ] src/data-table/components/data-table-toolbar.tsx
- [ ] src/data-table/components/data-table.tsx
- [ ] src/data-table/components/generated-table.tsx

### Hooks

- [ ] src/data-table/hooks/use-data-table-flat-items.ts
- [ ] src/data-table/hooks/use-data-table-grouping.ts
- [ ] src/data-table/hooks/use-data-table.ts
- [ ] src/data-table/hooks/use-virtualized-scroll.ts
- [ ] src/hooks/.gitkeep
- [ ] src/hooks/use-media-query.ts
- [ ] src/hooks/use-mobile.ts

### Utilities

- [ ] src/animations.css
- [ ] src/components/.gitkeep
- [ ] src/data-table/components/data-table-helpers.ts
- [ ] src/data-table/index.ts
- [ ] src/data-table/lib/constants.ts
- [ ] src/data-table/lib/grouping.ts
- [ ] src/data-table/lib/types.ts
- [ ] src/data-table/lib/virtualization.ts
- [ ] src/lib/.gitkeep
- [ ] src/lib/seed.ts
- [ ] src/lib/utils.ts
- [ ] src/motion/react.ts
- [ ] src/motion/transitions.ts
- [ ] src/motion/variants.ts
- [ ] src/styles.css

### Tests

- [ ] src/components/data-display/image-placeholder.stories.tsx
- [ ] src/components/data-display/payment-card-brand-icon.stories.tsx
- [ ] src/components/data-display/seeded-avatar.stories.tsx
- [ ] src/components/data-display/status-badge.stories.tsx
- [ ] src/components/data-display/status-circle.stories.tsx
- [ ] src/components/feedback/alert-message.stories.tsx
- [ ] src/components/feedback/confirm-dialog.stories.tsx
- [ ] src/components/feedback/empty-state-card.stories.tsx
- [ ] src/components/feedback/error-state.stories.tsx
- [ ] src/components/feedback/pending-state.stories.tsx
- [ ] src/components/forms/colorpicker.stories.tsx
- [ ] src/components/forms/datepicker.stories.tsx
- [ ] src/components/layout/settings-panel.stories.tsx
- [ ] src/components/layout/workspace-topbar.stories.tsx
- [ ] src/components/layout/workspace.stories.tsx
- [ ] src/data-table/data-table-grouping.stories.tsx
- [ ] src/data-table/data-table-virtualization.stories.tsx
- [ ] src/data-table/lib/grouping.test.ts
- [ ] src/data-table/lib/virtualization.test.ts

### Config/build

- [ ] components.json
- [ ] package.json
- [ ] tsconfig.json
- [ ] vitest.config.ts

### Docs

- [ ] CLAUDE.md
- [ ] src/data-table/README.md

## Excluded Files

- None.

## Area Verification

- [ ] Local lint completed for this area
- [ ] Local typecheck completed for this area
- [ ] Relevant unit/component tests completed
- [ ] Relevant route/page behavior reviewed
- [ ] No unused imports, variables, private helpers, or obvious dead code remain
- [ ] No obvious duplication remains
- [ ] Comments and JSDoc reviewed
- [ ] Component structure, props, state ownership, derived state, and effects reviewed
- [ ] Form and validation behavior reviewed where relevant
- [ ] Data fetching, mutation side effects, query keys, cache invalidation, and optimistic UI reviewed where relevant
- [ ] Loading, error, empty, and disabled states preserved
- [ ] URL search params, navigation, and redirects reviewed where relevant
- [ ] Accessibility, keyboard behavior, and focus behavior reviewed
- [ ] Responsive behavior and styling consistency reviewed
- [ ] i18n/message keys reviewed where relevant
- [ ] Rendering performance reviewed; unnecessary memoization removed and necessary memoization preserved
- [ ] Repeated UI patterns reviewed for extraction without over-abstraction
- [ ] Public component/API behavior preserved
- [ ] Tests still assert meaningful behavior

## Progress Rules

- A file checkbox may only be checked after the relevant shared file review template has been applied.
- Only add notes under a file when useful; keep notes short and factual.
- Do not mark a file complete after only formatting, import cleanup, or JSDoc changes.
- If no code change is useful, a short note such as `Reviewed, no useful changes needed.` is enough.
- If validation cannot run, record the blocker and residual risk before moving on.

## Leave Unchanged Rules

- Leave a file unchanged when the current implementation is clear, typed, convention-compliant, tested enough for its risk, and not meaningfully duplicated.
- Do not churn stable files for wording, formatting, or JSDoc-only changes unless the file is already being edited for a substantive reason.
- Do not split a file solely because it is large; split only when ownership or readability improves.

## Helper Extraction Rules

- Extract a helper when it names complex logic, removes real duplication, or isolates a meaningful edge case.
- Keep helpers local until reuse across files is real or a repo pattern already provides a shared location.
- Do not create broad `utils.ts` or dumping-ground files; use specific names and existing concern folders.

## Shared Utility Rules

- Create shared utilities only when at least two real consumers benefit or the concern is genuinely cross-cutting.
- Prefer existing package exports and local helpers before adding a new public API.
- Review every consumer when changing shared utility behavior or exported types.

## Risky Change Rules

- Extra care is required for auth, permissions, workspace isolation, payment/billing, email delivery, file storage, Pub/Sub, webhook, migration, i18n, and router changes.
- Do not edit generated files by hand; regenerate through the documented commands.
- Do not read or log secrets, tokens, cookies, password hashes, raw passwords, payment details, or raw auth headers.
- Do not remove files based only on Knip or search output when framework conventions, route generation, dynamic imports, or config references may apply.
- Frontend-specific review: behavior, state, effects, accessibility, UX states, duplication, rendering performance, and readability must all be reviewed.
- Preserve loading, error, empty, disabled, focus, keyboard, responsive, form, data-fetching, mutation, URL state, and navigation behavior unless fixing a confirmed bug.

## Safety Rules

- Do not change behavior intentionally.
- Do not remove dynamic/framework-referenced files without proving they are unused.
- Do not weaken types or validation.
- Do not remove UI states.
- Do not remove auth/permission checks.
- Do not move side effects across transaction boundaries without understanding consequences.
- Do not add abstractions unless they reduce real duplication or clarify difficult logic.
- Do not mark a file complete after only formatting, JSDoc, or import cleanup.

## Do Not Mark Complete Until

- The relevant shared file review template has been applied to the file.
- Relevant area verification items have been considered.
- Any change has targeted validation or a documented validation blocker.
- No known refactor-introduced failures remain.

## File Review Templates

### React component/page template

A React component/page file may only be marked complete after checking:

- Main component is near the top after imports/types/constants
- File structure is readable and consistent
- Names are clear and domain-specific
- Helpers/subcomponents are reviewed or extracted
- Props and types are reviewed
- State and effects are reviewed
- Forms and validation are reviewed where relevant
- Data fetching and mutations are reviewed where relevant
- Loading, error, empty, and disabled states are preserved
- Accessibility, keyboard behavior, and focus behavior are reviewed
- Responsive styling is reviewed
- Rendering performance is reviewed
- Duplication, dead code, and unused imports are removed
- JSDoc and inline comments are reviewed
- Tests are updated or confirmed unnecessary

### Hook template

A hook file may only be marked complete after checking:

- Hook responsibility is clear
- Inputs and outputs are typed clearly
- State and effects are reviewed
- Dependencies are reviewed
- Cleanup/unsubscribe behavior is reviewed where relevant
- Data fetching/cache behavior is reviewed where relevant
- Error/loading behavior is reviewed where relevant
- Reuse and duplication are reviewed
- JSDoc and inline comments are reviewed
- Tests are updated or confirmed unnecessary

### API/handler/route/resolver template

An API/handler/route/resolver file may only be marked complete after checking:

- Main export is near the top after imports/types/constants
- File structure is readable and consistent
- Names are clear and domain-specific
- Helpers are reviewed or extracted
- Request validation is reviewed
- Response shape is reviewed
- Auth, permission, and tenant/workspace scoping are reviewed
- Error handling and status codes are reviewed
- Database queries and transactions are reviewed
- Side effects and logging are reviewed
- Idempotency and race condition risks are reviewed where relevant
- Duplication, dead code, and unused imports are removed
- JSDoc and inline comments are reviewed
- Tests are updated or confirmed unnecessary

### Utility/helper template

A utility/helper file may only be marked complete after checking:

- Responsibility is clear
- Names and readability are reviewed
- Types are reviewed
- Edge cases are reviewed
- Duplication is reviewed
- Public export necessity is reviewed
- Call sites are reviewed if changed
- JSDoc and inline comments are reviewed
- Tests are updated or confirmed unnecessary

### Schema/validation template

A schema/validation file may only be marked complete after checking:

- Boundary responsibility is clear
- Required, optional, nullable, and nullish behavior is reviewed
- Defaults, transforms, and refinements are reviewed
- Enum and status handling is reviewed
- Input/output type inference is reviewed
- Error messages are reviewed
- Backward compatibility is reviewed
- Call sites are reviewed if changed
- Tests are updated or confirmed unnecessary

### Database/repository template

A database/repository file may only be marked complete after checking:

- Query/schema responsibility is clear
- Query correctness and return shapes are reviewed
- Transaction usage is reviewed where relevant
- Relation loading and N+1 risks are reviewed
- Index and where-clause assumptions are reviewed
- Tenant/workspace scoping is reviewed where relevant
- Soft-delete/revoked/deleted state handling is reviewed
- Status, date, and money handling are reviewed where relevant
- Tests are updated or confirmed unnecessary

### Test template

A test file may only be marked complete after checking:

- Test purpose is clear
- Assertions remain meaningful
- Mocks and fixtures are reviewed
- Duplication is reviewed
- Critical edge cases are reviewed
- Async behavior is reviewed
- Test names are reviewed
- Dead setup is removed
- Test still passes

### Config/build template

A config/build file may only be marked complete after checking:

- Config purpose is clear
- Environment assumptions are reviewed
- Build and CI compatibility is reviewed
- Exports and imports are reviewed
- Duplication and dead config are reviewed
- Relevant validation command is identified

### Docs template

A docs file may only be marked complete after checking:

- Document purpose is clear
- Facts are checked against code or canonical docs where relevant
- Terminology matches product glossary/domain docs
- Commands and paths are reviewed
- Outdated instructions are removed or flagged
- Open questions or assumptions are documented
- No invented behavior is added

### Infrastructure template

An infrastructure file may only be marked complete after checking:

- Infrastructure purpose is clear
- Variables and outputs are reviewed
- Secrets and state handling are reviewed
- Provider/module compatibility is reviewed
- Plan/apply blast radius is considered
- Formatting/validation command is identified

### Asset template

An asset file may only be marked complete after checking:

- Asset purpose and references are reviewed
- Naming and placement are reviewed
- Accessibility/alt-text impact is reviewed where relevant
- Build/static serving impact is reviewed
- No risky asset removal happens without reference proof

## Definition of Done

This area is complete only when:

- [ ] Every listed source file is checked
- [ ] Every changed file has been formatted
- [ ] Every changed file has been typechecked through the strongest available command
- [ ] Relevant tests have been run
- [ ] Knip/dead-code findings for this area have been reviewed where applicable
- [ ] No known refactor-introduced failures remain
- [ ] Remaining risks or skipped files for packages/ui are documented
