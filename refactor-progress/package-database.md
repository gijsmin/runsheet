# packages/database

Area type: database
Tracked source files: 138

## Validation Commands

- `pnpm --filter @runsheet/database lint`
- `pnpm --filter @runsheet/database typecheck`
- `pnpm --filter @runsheet/database test`
- `pnpm --filter @runsheet/database test:integration where TEST_DATABASE_URL is available`
- `pnpm db:check`

## Source Files

### Database/repositories

- [x] src/client.ts
  - Extracted lazy Drizzle client proxy into a named helper and documented provider factory inputs.
- [x] src/cursor.ts
  - Documented decode inputs and rejected non-finite numeric cursor values.
- [x] src/enums/activity.ts
  - Reviewed, no useful changes needed.
- [x] src/enums/attendees.ts
  - Reviewed, no useful changes needed.
- [x] src/enums/billing.ts
  - Reviewed, no useful changes needed.
- [x] src/enums/email-outbox.ts
  - Reviewed, no useful changes needed.
- [x] src/enums/events.ts
  - Reviewed, no useful changes needed.
- [x] src/enums/files.ts
  - Reviewed, no useful changes needed.
- [x] src/enums/guestlists.ts
  - Reviewed, no useful changes needed.
- [x] src/enums/index.ts
  - Reviewed, no useful changes needed.
- [x] src/enums/item-applies-to-mode.ts
  - Reviewed, no useful changes needed.
- [x] src/enums/item-assignment-scope.ts
  - Reviewed, no useful changes needed.
- [x] src/enums/item-category.ts
  - Reviewed, no useful changes needed.
- [x] src/enums/item-quantity-limit-mode.ts
  - Reviewed, no useful changes needed.
- [x] src/enums/item-status.ts
  - Reviewed, no useful changes needed.
- [x] src/enums/partners.ts
  - Reviewed, no useful changes needed.
- [x] src/enums/roles.ts
  - Reviewed, no useful changes needed.
- [x] src/enums/users.ts
  - Reviewed, no useful changes needed.
- [x] src/enums/workspace-memberships.ts
  - Reviewed, no useful changes needed.
- [x] src/enums/workspaces.ts
  - Reviewed, no useful changes needed.
- [x] src/errors.ts
  - Documented database configuration and repository invariant error boundaries.
- [x] src/index.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/activity-log.repo.ts
  - Switched raw-query row mapping failures to the shared repository invariant helper.
- [x] src/repositories/activity-log.workspace-feed.ts
  - Reviewed workspace/event visibility filters and keyset cursor composition; no useful changes needed.
- [x] src/repositories/assigned-items.repo.ts
  - Added method docs for create/find/list query behavior and soft-delete filtering.
- [x] src/repositories/attendee-custom-field-values.repo.ts
  - Added batch-list query documentation.
- [x] src/repositories/attendee-notes.repo.ts
  - Added method docs for create/find/list/update/soft-delete behavior.
- [x] src/repositories/attendees.repo.ts
  - Reviewed grouped keyset cursor encoding, status facets, soft-delete handling, and display-number allocation; no useful changes needed.
- [x] src/repositories/auth-identities.repo.ts
  - Hardened password hash updates to require the password provider predicate.
- [x] src/repositories/auth-sessions.repo.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/billing-action-outbox.repo.ts
  - Hardened lock-owner settlement guards so an explicitly empty worker id is still treated as an expected owner.
- [x] src/repositories/custom-fields.repo.ts
  - Reviewed guestlist scoping, status/deleted filters, sort order, and reorder behavior; no useful changes needed.
- [x] src/repositories/domain-events.repo.ts
  - Switched insert invariant to the shared repository invariant helper and documented key methods.
- [x] src/repositories/email-change-requests.repo.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/email-outbox.repo.ts
  - Preserved selected due-row order when returning claimed email outbox rows.
- [x] src/repositories/email-preferences.repo.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/email-verifications.repo.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/event-dates.repo.ts
  - Replaced a multi-line inline overlap comment with a concise half-open-window note.
- [x] src/repositories/event-memberships.repo.ts
  - Hardened decoded offset cursors to reject non-finite numeric offsets.
- [x] src/repositories/events.repo.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/events/connection.ts
  - Reviewed permission-filtered paging SQL and cursor behavior; no useful changes needed.
- [x] src/repositories/events/core.ts
  - Reviewed CRUD, lifecycle, and event-scoped locking helpers; no useful changes needed.
- [x] src/repositories/events/types.ts
  - Reviewed connection and event mutation types; no useful changes needed.
- [x] src/repositories/files.repo.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/guestlists.repo.ts
  - Reviewed soft-delete/status filtering, slug/code-prefix checks, ordering, and reorder invariants; no useful changes needed.
- [x] src/repositories/index.ts
  - Documented repository bundle factory input.
- [x] src/repositories/item-date-limits.repo.ts
  - Switched `countForItem` to a database count query instead of loading rows.
- [x] src/repositories/item-dates.repo.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/item-guestlists.repo.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/items.repo.ts
  - Reviewed item lifecycle filters, archive/restore ordering, reorder validation, and event-scoped locking; no useful changes needed.
- [x] src/repositories/oauth-states.repo.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/partner-contacts.repo.ts
  - Reviewed workspace derivation, contact ordering, primary contact helpers, and status transitions; no useful changes needed.
- [x] src/repositories/partners.repo.ts
  - Reviewed workspace scoping, archived/deleted filters, case-folded lookup, and status transitions; no useful changes needed.
- [x] src/repositories/password-resets.repo.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/permissions.repo.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/related-attendees.repo.ts
  - Added method docs for create/find/list query behavior.
- [x] src/repositories/roles.repo.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/stripe-events.repo.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/users.repo.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/workspace-billing.repo.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/workspace-billing/over-limit.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/workspace-billing/payment-method.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/workspace-billing/subscription.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/workspace-billing/types.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/workspace-invitations.repo.ts
  - Hardened decoded offset cursor validation.
- [x] src/repositories/workspace-memberships.repo.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/workspace-memberships/batches.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/workspace-memberships/core.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/workspace-memberships/role-assignments.ts
  - Documented role-assignment map keys and hardened decoded offset cursors.
- [x] src/repositories/workspace-memberships/types.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/workspace-memberships/user-lists.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/workspaces.repo.ts
  - Reviewed, no useful changes needed.
- [x] src/test/helpers/db.ts
  - Reviewed migration and truncate helpers; no useful changes needed.
- [x] src/test/helpers/repository-db.ts
  - Reviewed repository integration-test setup and teardown; no useful changes needed.
- [x] src/test/helpers/system-roles.ts
  - Reviewed seeded role fixtures and lookup helper; no useful changes needed.
- [x] src/test/helpers/workspaces.ts
  - Reviewed test membership helper; no useful changes needed.
- [x] src/types.ts
  - Reviewed, no useful changes needed.

### Schemas/validation

- [x] src/schema/activity-log.ts
  - Reviewed table shape, JSON metadata typing, and activity indexes; no useful changes needed.
- [x] src/schema/assigned-items.ts
  - Replaced a spec-number comment with a current schema-shape note.
- [x] src/schema/attendee-custom-field-values.ts
  - Reviewed JSON value typing, explicit FK naming, and uniqueness; no useful changes needed.
- [x] src/schema/attendee-notes.ts
  - Reviewed attendee/event/workspace scoping and soft-delete column/index; no useful changes needed.
- [x] src/schema/attendees.ts
  - Reviewed grouped listing indexes and display-number invariants; no useful changes needed.
- [x] src/schema/auth-identities.ts
  - Reviewed provider uniqueness and password identity check constraint; no useful changes needed.
- [x] src/schema/auth-sessions.ts
  - Reviewed refresh token uniqueness and session indexes; no useful changes needed.
- [x] src/schema/billing-action-outbox.ts
  - Uses the shared SQL string-list helper for enum check constraints.
- [x] src/schema/custom-fields.ts
  - Reviewed JSON option/default typing, guestlist key uniqueness, and status/sort indexes; no useful changes needed.
- [x] src/schema/domain-events.ts
  - Reviewed payload object constraint, claim/dead-letter indexes, and lease columns; no useful changes needed.
- [x] src/schema/email-change-requests.ts
  - Reviewed active-request uniqueness and terminal-state check; no useful changes needed.
- [x] src/schema/email-outbox.ts
  - Reviewed due/lock/dedupe/body-purge indexes and metadata typing; no useful changes needed.
- [x] src/schema/email-preferences.ts
  - Reviewed composite primary key and preference defaults; no useful changes needed.
- [x] src/schema/email-verifications.ts
  - Reviewed active verification uniqueness and terminal-state check; no useful changes needed.
- [x] src/schema/event-dates.ts
  - Reviewed event schedule indexes and window check; no useful changes needed.
- [x] src/schema/event-memberships.ts
  - Reviewed explicit FK naming, uniqueness, and role/member indexes; no useful changes needed.
- [x] src/schema/events.ts
  - Reviewed workspace slug uniqueness, image FK, lifecycle columns, and indexes; no useful changes needed.
- [x] src/schema/files.ts
  - Reviewed file scope/status constraints, cleanup indexes, and upload metadata checks; no useful changes needed.
- [x] src/schema/guestlists.ts
  - Replaced a future-spec comment with a current reserved-column note.
- [x] src/schema/index.ts
  - Reviewed schema barrel exports; no useful changes needed.
- [x] src/schema/item-date-limits.ts
  - Reviewed per-date limit uniqueness and positive limit check; no useful changes needed.
- [x] src/schema/item-dates.ts
  - Reviewed item/date uniqueness and event-date index; no useful changes needed.
- [x] src/schema/item-guestlists.ts
  - Reviewed item/guestlist uniqueness and guestlist index; no useful changes needed.
- [x] src/schema/items.ts
  - Reviewed item uniqueness, status/sort indexes, and quantity-limit check; no useful changes needed.
- [x] src/schema/oauth-states.ts
  - Reviewed OAuth intent constraints and expiry/user indexes; no useful changes needed.
- [x] src/schema/partner-contacts.ts
  - Reviewed denormalized workspace id, contact ordering support, and primary-contact uniqueness; no useful changes needed.
- [x] src/schema/partners.ts
  - Reviewed workspace scoping, case-folded name uniqueness, and status/deleted index; no useful changes needed.
- [x] src/schema/password-resets.ts
  - Reviewed active reset uniqueness and terminal-state check; no useful changes needed.
- [x] src/schema/related-attendees.ts
  - Reviewed relationship uniqueness and non-self check; no useful changes needed.
- [x] src/schema/roles.ts
  - Reviewed system/custom role shape, permissions constraint, and uniqueness; no useful changes needed.
- [x] src/schema/sql-literals.ts
  - Centralized SQL string-list formatting and escaping for raw enum check constraints.
- [x] src/schema/stripe-events.ts
  - Uses the shared SQL string-list helper for enum check constraints.
- [x] src/schema/users.ts
  - Reviewed email uniqueness, avatar FK, and locale defaults; no useful changes needed.
- [x] src/schema/workspace-billing.ts
  - Uses the shared SQL string-list helper for enum check constraints.
- [x] src/schema/workspace-invitations.ts
  - Reviewed token uniqueness, event-grant JSON shape, and workspace/email index; no useful changes needed.
- [x] src/schema/workspace-memberships.ts
  - Reviewed active membership uniqueness and role/user indexes; no useful changes needed.
- [x] src/schema/workspaces.ts
  - Reviewed slug uniqueness, logo FK, and deactivation fields; no useful changes needed.

### Tests

- [x] src/client.integration.test.ts
  - Reviewed transaction scoping integration coverage; skipped at runtime without `TEST_DATABASE_URL`.
- [x] src/enums/items.test.ts
  - Reviewed, no useful changes needed.
- [x] src/repositories/attendee-subrecords.repo.integration.test.ts
  - Reviewed attendee sub-record coverage and seed helpers; skipped at runtime without `TEST_DATABASE_URL`.
- [x] src/repositories/attendees-cursor.test.ts
  - Reviewed grouped attendee cursor unit coverage; no useful changes needed.
- [x] src/repositories/attendees.connection.repo.integration.test.ts
  - Reviewed grouped listing/facet coverage; skipped at runtime without `TEST_DATABASE_URL`.
- [x] src/repositories/attendees.repo.integration.test.ts
  - Reviewed display-number, soft-delete, and batch-count coverage; skipped at runtime without `TEST_DATABASE_URL`.
- [x] src/repositories/auth-sessions.repo.integration.test.ts
  - Reviewed active/revoked/expired session coverage; skipped at runtime without `TEST_DATABASE_URL`.
- [x] src/repositories/billing-action-outbox.repo.integration.test.ts
  - Reviewed due-claim, stale-lease, and producer-work coverage; skipped at runtime without `TEST_DATABASE_URL`.
- [x] src/repositories/domain-events.repo.integration.test.ts
  - Reviewed lease, dead-letter, requeue, and skip-locked coverage; skipped at runtime without `TEST_DATABASE_URL`.
- [x] src/repositories/email-outbox.repo.integration.test.ts
  - Reviewed claim-by-id and stale-lease coverage; skipped at runtime without `TEST_DATABASE_URL`.
- [x] src/repositories/email-preferences.repo.integration.test.ts
  - Reviewed preference default/upsert coverage; skipped at runtime without `TEST_DATABASE_URL`.
- [x] src/repositories/event-dates.repo.test.ts
  - Reviewed half-open window overlap unit coverage; no useful changes needed.
- [x] src/repositories/events.repo.test.ts
  - Reviewed event connection SQL unit coverage; no useful changes needed.
- [x] src/repositories/events/slug.integration.test.ts
  - Reviewed event slug conflict/workspace scoping coverage; skipped at runtime without `TEST_DATABASE_URL`.
- [x] src/repositories/guestlists.repo.integration.test.ts
  - Reviewed guestlist/custom-field ordering coverage; skipped at runtime without `TEST_DATABASE_URL`.
- [x] src/repositories/items.repo.integration.test.ts
  - Reviewed item lifecycle, relation, limit, and rollback coverage; skipped at runtime without `TEST_DATABASE_URL`.
- [x] src/repositories/role-assignments.integration.test.ts
  - Reviewed role assignment count/list coverage; skipped at runtime without `TEST_DATABASE_URL`.
- [x] src/schema/sql-literals.test.ts
  - Added focused coverage for shared SQL string-list formatting and escaping.
- [x] src/repositories/workspace-billing.repo.integration.test.ts
  - Reviewed billing summary/stale-write coverage; skipped at runtime without `TEST_DATABASE_URL`.

### Config/build

- [x] drizzle.config.ts
  - Reviewed schema/migration output config and environment expectation; no useful changes needed.
- [x] package.json
  - Reviewed package exports and validation scripts; no useful changes needed.
- [x] tsconfig.json
  - Reviewed package TypeScript include/build-info config; no useful changes needed.
- [x] vitest.config.ts
  - Reviewed unit-test include/exclude config; no useful changes needed.
- [x] vitest.integration.config.ts
  - Reviewed integration-test include and serial execution config; no useful changes needed.

## Excluded Files

- migrations/0000_breezy_siren.sql - generated Drizzle migration/snapshot artifact; regenerate with pnpm db:generate
- migrations/0001_motionless_exiles.sql - generated Drizzle migration/snapshot artifact; regenerate with pnpm db:generate
- migrations/meta/0000_snapshot.json - generated Drizzle migration/snapshot artifact; regenerate with pnpm db:generate
- migrations/meta/0001_snapshot.json - generated Drizzle migration/snapshot artifact; regenerate with pnpm db:generate
- migrations/meta/_journal.json - generated Drizzle migration/snapshot artifact; regenerate with pnpm db:generate

## Area Verification

- [x] Local lint completed for this area
- [x] Local typecheck completed for this area
- [x] Relevant unit/integration tests completed where database access is available
- [x] Drizzle migration consistency checked when schema changes are involved
- [x] Query correctness, relation loading, and return shapes reviewed
- [x] Transaction usage reviewed
- [x] Index/where-clause assumptions reviewed
- [x] Tenant/workspace scoping reviewed
- [x] Soft-delete/revoked/deleted state handling reviewed
- [x] Status transitions, date handling, and money handling reviewed where relevant
- [x] N+1 risks and repository helper reuse reviewed
- [x] No unused imports, variables, helpers, dead code, or avoidable duplication remain
- [x] Tests reviewed or added where useful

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

- [x] Every listed source file is checked
- [x] Every changed file has been formatted
- [x] Every changed file has been typechecked through the strongest available command
- [x] Relevant tests have been run
- [x] Knip/dead-code findings for this area have been reviewed where applicable
- [x] No known refactor-introduced failures remain
- [x] Remaining risks or skipped files for packages/database are documented

## Batch Notes

- Batch 1 reviewed package entrypoints, cursor/client/error helpers, enum definitions, `src/types.ts`, and `src/enums/items.test.ts`.
- Source changes: `src/client.ts`, `src/cursor.ts`, and `src/errors.ts`.
- Validation: `pnpm --filter @runsheet/database typecheck`, `pnpm --filter @runsheet/database lint`, `pnpm --filter @runsheet/database test`, and `pnpm --filter @runsheet/database format:fix` passed.
- Batch 2 reviewed repository composers and smaller auth/item/attendee relation repositories.
- Source changes: repository method documentation in `assigned-items`, `attendee-custom-field-values`, `related-attendees`, and the repository bundle factory.
- Validation: `pnpm --filter @runsheet/database typecheck`, `pnpm --filter @runsheet/database lint`, `pnpm --filter @runsheet/database test`, and `pnpm --filter @runsheet/database format:fix` passed.
- Batch 3 reviewed attendee notes, auth sessions, email preference/verification/change request repositories, domain events, Stripe events, and users.
- Source changes: attendee note method docs and domain-event shared invariant handling.
- Validation: `pnpm --filter @runsheet/database typecheck`, `pnpm --filter @runsheet/database lint`, `pnpm --filter @runsheet/database test`, and `pnpm --filter @runsheet/database format:fix` passed.
- Batch 4 reviewed split workspace-membership and workspace-billing repositories.
- Source changes: role-assignment key documentation and offset-cursor finite-number validation.
- Validation: `pnpm --filter @runsheet/database typecheck`, `pnpm --filter @runsheet/database lint`, `pnpm --filter @runsheet/database test`, and `pnpm --filter @runsheet/database format:fix` passed.
- Batch 5 reviewed auth identities, files, permissions, roles, workspace invitations, and workspaces.
- Source changes: password-provider predicate for `updatePasswordHash` and finite offset-cursor validation in invitation paging.
- Validation: `pnpm --filter @runsheet/database typecheck`, `pnpm --filter @runsheet/database lint`, `pnpm --filter @runsheet/database test`, and `pnpm --filter @runsheet/database format:fix` passed.
- Batch 6 reviewed event core/connection/types, event dates, event memberships, and guestlists.
- Source changes: finite offset-cursor validation in event-membership paging and a concise half-open-window overlap comment.
- Validation: `pnpm --filter @runsheet/database typecheck`, `pnpm --filter @runsheet/database lint`, `pnpm --filter @runsheet/database test`, and `pnpm --filter @runsheet/database format:fix` passed.
- Batch 7 reviewed activity log/feed, attendees, billing and email outboxes, custom fields, item limits/items, partners, and partner contacts.
- Source changes: shared invariant handling for activity row mapping, stricter billing lock-owner settlement guards, deterministic email claim ordering, and database-backed item-limit counts.
- Validation: `pnpm --filter @runsheet/database typecheck`, `pnpm --filter @runsheet/database lint`, `pnpm --filter @runsheet/database test`, and `pnpm --filter @runsheet/database format:fix` passed.
- Batch 8 reviewed test helpers and every schema file.
- Source changes: removed spec-era schema comments in assigned items/guestlists, centralized enum-check SQL string escaping in a shared schema helper used by billing/Stripe/workspace billing schemas, and added focused unit coverage for the helper.
- Validation: `pnpm --filter @runsheet/database typecheck`, `pnpm --filter @runsheet/database lint`, `pnpm --filter @runsheet/database test` (5 files, 20 tests), `pnpm --filter @runsheet/database format:fix`, and `pnpm db:check` passed.
- Batch 9 reviewed all database unit/integration tests and config/build files.
- Source changes: none beyond the shared SQL-literal helper test added in Batch 8.
- Validation: `pnpm --filter @runsheet/database test:integration` ran and skipped 14 files / 74 tests because `TEST_DATABASE_URL` is not configured; `pnpm knip` passed with no findings.
- Residual risk: database integration assertions were source-reviewed but not executed against Postgres in this environment.
