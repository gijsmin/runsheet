# packages/pubsub

Area type: backend
Tracked source files: 30

## Validation Commands

- `pnpm --filter @runsheet/pubsub lint`
- `pnpm --filter @runsheet/pubsub typecheck`
- `pnpm --filter @runsheet/pubsub test`
- `pnpm --filter @runsheet/pubsub test:integration where relevant`

## Source Files

### API/handlers/routes

- [x] src/constants.ts
  - Reviewed topic naming, channels, delivery policy, and provider constants; no useful changes needed.
- [x] src/consumer.ts
  - Reviewed decode/validation result matrix and handler dispatch behavior; no useful changes needed.
- [x] src/create-publisher.ts
  - Reviewed provider factory and unsupported-provider handling; no useful changes needed.
- [x] src/define-topic.ts
  - Reviewed topic definition defaults and typed payload inference; no useful changes needed.
- [x] src/envelope.ts
  - Reviewed envelope structure, metadata omission behavior, and decode errors; no useful changes needed.
- [x] src/errors.ts
  - Reviewed package-specific error classes and non-sensitive context; no useful changes needed.
- [x] src/index.ts
  - Reviewed root provider-agnostic exports; no useful changes needed.
- [x] src/providers/gcp/gcp-publisher.ts
  - Reviewed channel publishing, attributes, and validation-before-publish behavior; no useful changes needed.
- [x] src/providers/gcp/gcp-push-route.ts
  - Aligned missing-handler behavior with the documented hook contract by calling `onUnhandledTopic`.
- [x] src/providers/gcp/index.ts
  - Reviewed GCP subpath exports; no useful changes needed.
- [x] src/providers/gcp/types.ts
  - Reviewed push body schema, logger shape, and route options; no useful changes needed.
- [x] src/publisher.ts
  - Reviewed shared payload validation/envelope build path; no useful changes needed.
- [x] src/registry.ts
  - Reviewed central topic contracts, channel mapping, and lookup helpers; no useful changes needed.
- [x] src/testing/in-memory-publisher.ts
  - Reviewed in-memory validation, recording, reset, and dispatch behavior; no useful changes needed.
- [x] src/testing/index.ts
  - Reviewed testing subpath exports; no useful changes needed.
- [x] src/types.ts
  - Reviewed publisher, envelope, metadata, and handler contracts; no useful changes needed.

### Tests

- [x] src/consumer.test.ts
  - Reviewed decode/dispatch result coverage; no useful changes needed.
- [x] src/create-publisher.test.ts
  - Reviewed provider factory coverage; no useful changes needed.
- [x] src/define-topic.test.ts
  - Reviewed topic default/metadata coverage; no useful changes needed.
- [x] src/envelope.test.ts
  - Reviewed envelope metadata, encoding, and decode coverage; no useful changes needed.
- [x] src/providers/gcp/gcp-publisher.test.ts
  - Reviewed GCP publisher payload/channel/attribute coverage; no useful changes needed.
- [x] src/providers/gcp/gcp-push-route.test.ts
  - Added coverage that a known topic with no handler calls `onUnhandledTopic`.
- [x] src/publisher.test.ts
  - Reviewed shared validation/envelope coverage; no useful changes needed.
- [x] src/registry.test.ts
  - Reviewed live topic contract coverage; no useful changes needed.
- [x] src/testing/in-memory-publisher.test.ts
  - Reviewed in-memory publisher validation/dispatch coverage; no useful changes needed.

### Config/build

- [x] package.json
  - Reviewed exports, dependencies, and validation scripts; no useful changes needed.
- [x] tsconfig.json
  - Reviewed package TypeScript include/build-info config; no useful changes needed.
- [x] vitest.config.ts
  - Reviewed unit-test include/exclude config; no useful changes needed.
- [x] vitest.integration.config.ts
  - Reviewed integration-test include and serial execution config; no useful changes needed.

### Docs

- [x] README.md
  - Reviewed documented behavior against code, including push route response matrix and outbox trigger guidance; no useful changes needed.

## Excluded Files

- None.

## Area Verification

- [x] Local lint completed for this area
- [x] Local typecheck completed for this area
- [x] Relevant unit/integration tests completed
- [x] Worker/job/handler behavior reviewed where relevant
- [x] Request/message validation reviewed
- [x] External side effects, queues, Pub/Sub, Stripe, email, and storage behavior reviewed where relevant
- [x] Idempotency and duplicate-delivery behavior reviewed where relevant
- [x] Transaction boundaries and slow external calls reviewed
- [x] Logging and sensitive data exposure reviewed
- [x] No unused imports, variables, helpers, dead code, or avoidable duplication remain
- [x] Comments and JSDoc reviewed
- [x] Tests still assert meaningful behavior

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
- Backend-specific review: preserve worker loops, outbox semantics, external side effects, duplicate-delivery handling, logging, and transaction boundaries.
- Do not move slow external calls into transactions or make queue/webhook processing non-idempotent.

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
- [x] Remaining risks or skipped files for packages/pubsub are documented

## Batch Notes

- Batch 1 reviewed every pubsub source, test, config, and README file.
- Source changes: `registerGcpPubSubPushRoute` now calls `onUnhandledTopic` for known topics with no handler, matching the README response-matrix contract; the push-route test now covers this.
- Validation: `pnpm --filter @runsheet/pubsub typecheck`, `pnpm --filter @runsheet/pubsub lint`, `pnpm --filter @runsheet/pubsub test` (9 files, 52 tests), and `pnpm --filter @runsheet/pubsub format:fix` passed.
- Integration validation: `pnpm --filter @runsheet/pubsub test:integration` passed with no integration files found.
- Knip/dead-code coverage: reviewed by the latest repo-level `pnpm knip` run during the preceding database-area closeout; no findings.
