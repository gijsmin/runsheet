# packages/database

Area type: database
Tracked source files: 136

## Validation Commands

- `pnpm --filter @runsheet/database lint`
- `pnpm --filter @runsheet/database typecheck`
- `pnpm --filter @runsheet/database test`
- `pnpm --filter @runsheet/database test:integration where TEST_DATABASE_URL is available`
- `pnpm db:check`

## Source Files

### Database/repositories

- [ ] src/client.ts
- [ ] src/cursor.ts
- [ ] src/enums/activity.ts
- [ ] src/enums/attendees.ts
- [ ] src/enums/billing.ts
- [ ] src/enums/email-outbox.ts
- [ ] src/enums/events.ts
- [ ] src/enums/files.ts
- [ ] src/enums/guestlists.ts
- [ ] src/enums/index.ts
- [ ] src/enums/item-applies-to-mode.ts
- [ ] src/enums/item-assignment-scope.ts
- [ ] src/enums/item-category.ts
- [ ] src/enums/item-quantity-limit-mode.ts
- [ ] src/enums/item-status.ts
- [ ] src/enums/partners.ts
- [ ] src/enums/roles.ts
- [ ] src/enums/users.ts
- [ ] src/enums/workspace-memberships.ts
- [ ] src/enums/workspaces.ts
- [ ] src/errors.ts
- [ ] src/index.ts
- [ ] src/repositories/activity-log.repo.ts
- [ ] src/repositories/activity-log.workspace-feed.ts
- [ ] src/repositories/assigned-items.repo.ts
- [ ] src/repositories/attendee-custom-field-values.repo.ts
- [ ] src/repositories/attendee-notes.repo.ts
- [ ] src/repositories/attendees.repo.ts
- [ ] src/repositories/auth-identities.repo.ts
- [ ] src/repositories/auth-sessions.repo.ts
- [ ] src/repositories/billing-action-outbox.repo.ts
- [ ] src/repositories/custom-fields.repo.ts
- [ ] src/repositories/domain-events.repo.ts
- [ ] src/repositories/email-change-requests.repo.ts
- [ ] src/repositories/email-outbox.repo.ts
- [ ] src/repositories/email-preferences.repo.ts
- [ ] src/repositories/email-verifications.repo.ts
- [ ] src/repositories/event-dates.repo.ts
- [ ] src/repositories/event-memberships.repo.ts
- [ ] src/repositories/events.repo.ts
- [ ] src/repositories/events/connection.ts
- [ ] src/repositories/events/core.ts
- [ ] src/repositories/events/types.ts
- [ ] src/repositories/files.repo.ts
- [ ] src/repositories/guestlists.repo.ts
- [ ] src/repositories/index.ts
- [ ] src/repositories/item-date-limits.repo.ts
- [ ] src/repositories/item-dates.repo.ts
- [ ] src/repositories/item-guestlists.repo.ts
- [ ] src/repositories/items.repo.ts
- [ ] src/repositories/oauth-states.repo.ts
- [ ] src/repositories/partner-contacts.repo.ts
- [ ] src/repositories/partners.repo.ts
- [ ] src/repositories/password-resets.repo.ts
- [ ] src/repositories/permissions.repo.ts
- [ ] src/repositories/related-attendees.repo.ts
- [ ] src/repositories/roles.repo.ts
- [ ] src/repositories/stripe-events.repo.ts
- [ ] src/repositories/users.repo.ts
- [ ] src/repositories/workspace-billing.repo.ts
- [ ] src/repositories/workspace-billing/over-limit.ts
- [ ] src/repositories/workspace-billing/payment-method.ts
- [ ] src/repositories/workspace-billing/subscription.ts
- [ ] src/repositories/workspace-billing/types.ts
- [ ] src/repositories/workspace-invitations.repo.ts
- [ ] src/repositories/workspace-memberships.repo.ts
- [ ] src/repositories/workspace-memberships/batches.ts
- [ ] src/repositories/workspace-memberships/core.ts
- [ ] src/repositories/workspace-memberships/role-assignments.ts
- [ ] src/repositories/workspace-memberships/types.ts
- [ ] src/repositories/workspace-memberships/user-lists.ts
- [ ] src/repositories/workspaces.repo.ts
- [ ] src/test/helpers/db.ts
- [ ] src/test/helpers/repository-db.ts
- [ ] src/test/helpers/system-roles.ts
- [ ] src/test/helpers/workspaces.ts
- [ ] src/types.ts

### Schemas/validation

- [ ] src/schema/activity-log.ts
- [ ] src/schema/assigned-items.ts
- [ ] src/schema/attendee-custom-field-values.ts
- [ ] src/schema/attendee-notes.ts
- [ ] src/schema/attendees.ts
- [ ] src/schema/auth-identities.ts
- [ ] src/schema/auth-sessions.ts
- [ ] src/schema/billing-action-outbox.ts
- [ ] src/schema/custom-fields.ts
- [ ] src/schema/domain-events.ts
- [ ] src/schema/email-change-requests.ts
- [ ] src/schema/email-outbox.ts
- [ ] src/schema/email-preferences.ts
- [ ] src/schema/email-verifications.ts
- [ ] src/schema/event-dates.ts
- [ ] src/schema/event-memberships.ts
- [ ] src/schema/events.ts
- [ ] src/schema/files.ts
- [ ] src/schema/guestlists.ts
- [ ] src/schema/index.ts
- [ ] src/schema/item-date-limits.ts
- [ ] src/schema/item-dates.ts
- [ ] src/schema/item-guestlists.ts
- [ ] src/schema/items.ts
- [ ] src/schema/oauth-states.ts
- [ ] src/schema/partner-contacts.ts
- [ ] src/schema/partners.ts
- [ ] src/schema/password-resets.ts
- [ ] src/schema/related-attendees.ts
- [ ] src/schema/roles.ts
- [ ] src/schema/stripe-events.ts
- [ ] src/schema/users.ts
- [ ] src/schema/workspace-billing.ts
- [ ] src/schema/workspace-invitations.ts
- [ ] src/schema/workspace-memberships.ts
- [ ] src/schema/workspaces.ts

### Tests

- [ ] src/client.integration.test.ts
- [ ] src/enums/items.test.ts
- [ ] src/repositories/attendee-subrecords.repo.integration.test.ts
- [ ] src/repositories/attendees-cursor.test.ts
- [ ] src/repositories/attendees.connection.repo.integration.test.ts
- [ ] src/repositories/attendees.repo.integration.test.ts
- [ ] src/repositories/auth-sessions.repo.integration.test.ts
- [ ] src/repositories/billing-action-outbox.repo.integration.test.ts
- [ ] src/repositories/domain-events.repo.integration.test.ts
- [ ] src/repositories/email-outbox.repo.integration.test.ts
- [ ] src/repositories/email-preferences.repo.integration.test.ts
- [ ] src/repositories/event-dates.repo.test.ts
- [ ] src/repositories/events.repo.test.ts
- [ ] src/repositories/events/slug.integration.test.ts
- [ ] src/repositories/guestlists.repo.integration.test.ts
- [ ] src/repositories/items.repo.integration.test.ts
- [ ] src/repositories/role-assignments.integration.test.ts
- [ ] src/repositories/workspace-billing.repo.integration.test.ts

### Config/build

- [ ] drizzle.config.ts
- [ ] package.json
- [ ] tsconfig.json
- [ ] vitest.config.ts
- [ ] vitest.integration.config.ts

## Excluded Files

- migrations/0000_breezy_siren.sql - generated Drizzle migration/snapshot artifact; regenerate with pnpm db:generate
- migrations/0001_motionless_exiles.sql - generated Drizzle migration/snapshot artifact; regenerate with pnpm db:generate
- migrations/meta/0000_snapshot.json - generated Drizzle migration/snapshot artifact; regenerate with pnpm db:generate
- migrations/meta/0001_snapshot.json - generated Drizzle migration/snapshot artifact; regenerate with pnpm db:generate
- migrations/meta/_journal.json - generated Drizzle migration/snapshot artifact; regenerate with pnpm db:generate

## Area Verification

- [ ] Local lint completed for this area
- [ ] Local typecheck completed for this area
- [ ] Relevant unit/integration tests completed where database access is available
- [ ] Drizzle migration consistency checked when schema changes are involved
- [ ] Query correctness, relation loading, and return shapes reviewed
- [ ] Transaction usage reviewed
- [ ] Index/where-clause assumptions reviewed
- [ ] Tenant/workspace scoping reviewed
- [ ] Soft-delete/revoked/deleted state handling reviewed
- [ ] Status transitions, date handling, and money handling reviewed where relevant
- [ ] N+1 risks and repository helper reuse reviewed
- [ ] No unused imports, variables, helpers, dead code, or avoidable duplication remain
- [ ] Tests reviewed or added where useful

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
- Database-specific review: preserve repository factory boundaries, query semantics, tenant/workspace scoping, soft-delete/revoked handling, ordering, return shapes, and migration-generation rules.
- Do not hand-edit Drizzle migrations or introduce app/runtime imports into database packages.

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
- [ ] Remaining risks or skipped files for packages/database are documented
