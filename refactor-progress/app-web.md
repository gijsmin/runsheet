# apps/web

Area type: frontend
Tracked source files: 61

## Validation Commands

- `pnpm --filter @runsheet/web lint`
- `pnpm --filter @runsheet/web typecheck`
- `pnpm --filter @runsheet/web test`
- `pnpm --filter @runsheet/web build when route/static asset behavior changes`

## Source Files

### Components and pages

- [ ] src/components/site/Badge.tsx
- [ ] src/components/site/ComingSoonPage.tsx
- [ ] src/components/site/EarlyAccessForm.tsx
- [ ] src/components/site/EarlyAccessSection.tsx
- [ ] src/components/site/FadeIn.tsx
- [ ] src/components/site/FeatureCard.tsx
- [ ] src/components/site/FeaturesSection.tsx
- [ ] src/components/site/Footer.tsx
- [ ] src/components/site/Header.tsx
- [ ] src/components/site/HeroDashboardMockup.tsx
- [ ] src/components/site/HeroSection.tsx
- [ ] src/components/site/icons.tsx
- [ ] src/components/site/LanguageSwitcher.tsx
- [ ] src/components/site/Logo.tsx
- [ ] src/components/site/NotFoundPage.tsx
- [ ] src/components/site/PricingCard.tsx
- [ ] src/components/site/PricingSection.tsx
- [ ] src/components/site/TrustSection.tsx
- [ ] src/router.tsx
- [ ] src/routes/__root.tsx
- [ ] src/routes/404.tsx
- [ ] src/routes/index.tsx
- [ ] src/routes/nl.tsx

### Utilities

- [ ] src/components/site/backgrounds.ts
- [ ] src/config/site-env.ts
- [ ] src/config/site.ts
- [ ] src/lib/analytics.ts
- [ ] src/lib/i18n.ts
- [ ] src/lib/json-ld.ts
- [ ] src/lib/seo.ts
- [ ] src/lib/site-content.ts
- [ ] src/server.ts
- [ ] src/styles.css

### Tests

- [ ] src/components/site/button-rendering.test.ts
- [ ] src/config/site-env.test.ts
- [ ] src/lib/i18n.test.ts
- [ ] src/lib/seo.test.ts

### Config/build

- [ ] .env.example
- [ ] package.json
- [ ] scripts/emit-pages-assets.mjs
- [ ] tsconfig.json
- [ ] tsconfig.tools.json
- [ ] vite.config.ts
- [ ] vitest.config.ts

### Assets

- [ ] public/apple-touch-icon.png
- [ ] public/favicon-96x96.png
- [ ] public/favicon.ico
- [ ] public/favicon.svg
- [ ] public/llms.txt
- [ ] public/logo/favicon.svg
- [ ] public/logo/icon-canvas-black.svg
- [ ] public/logo/icon-canvas-grey.svg
- [ ] public/logo/icon-canvas-purple.svg
- [ ] public/logo/icon-white.svg
- [ ] public/logo/icon.svg
- [ ] public/logo/logo-full-white.svg
- [ ] public/logo/logo-full.svg
- [ ] public/og/runsheet-og.png
- [ ] public/site.webmanifest
- [ ] public/web-app-manifest-192x192.png
- [ ] public/web-app-manifest-512x512.png

## Excluded Files

- src/routeTree.gen.ts - generated TanStack Router artifact; regenerate with route generation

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
- [ ] Remaining risks or skipped files for apps/web are documented
