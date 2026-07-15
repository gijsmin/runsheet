# Mobile Branch Review and Improvement Design

**Date:** 2026-07-13

**Status:** Approved

## Goal

Review every change on `feature/mobile` against `main`, then improve the mobile
companion and its supporting API, database, validation, tooling, and docs. The
result must be safer, simpler, and easier to operate without inventing domain
rules or expanding unrelated product scope.

The user explicitly authorized small or large implementation and UX changes
inside the mobile companion's purpose. The implemented scope in
`docs/specs/0040-mobile-companion-app.md` remains the product baseline; listed
non-goals are not promoted without concrete evidence that the current product
cannot meet its goal otherwise.

## Approach

Use a correctness-first full-diff pass, followed by selective refactoring:

1. Separate generated outputs from hand-written source. Generated GraphQL,
   route, migration, persisted-operation, and lock artifacts are verified only
   through their owning commands and are never hand-edited.
2. Trace the security- and data-critical flows end to end: native login,
   refresh, logout, bearer/cookie coexistence, account switching, workspace and
   event isolation, local writes, outbox dispatch, server idempotency, pull
   reconciliation, conflict resolution, revocation, and recovery.
3. Fix confirmed security, data-loss, isolation, sync, crash, accessibility,
   and broken-flow defects before cleanup.
4. Simplify only where deletion, reuse, a native platform feature, or a smaller
   local boundary is demonstrably clearer. Do not add dependencies,
   speculative abstractions, service layers, or future scaffolding.
5. Improve mobile UX when the change clearly supports attendee lookup,
   creation, editing, check-in, account control, or sync recovery.

## Review Surfaces

- `apps/mobile`: navigation, native UX, authentication, encrypted local data,
  repositories, sync engine, conflict handling, observability, tests, build and
  Expo configuration.
- `apps/api`: mobile auth endpoints, shared request authentication, persisted
  operations, attendee change feed, optimistic concurrency, idempotency, rate
  limiting, CSRF boundaries, permission checks, and activity behavior.
- `packages/database`: attendee versioning, mutation receipts, repository
  scoping, constraints, and generated migrations.
- `packages/validation`: portable auth and attendee validation shared with the
  native client.
- Repository integration: workspace, Turbo, Biome, Knip, codegen, hooks, docs,
  and unrelated regressions in every file changed from `main`.

## Data and Security Invariants

- SQLite remains authoritative for operational screens; GraphQL remains sync
  transport.
- Every local operational read and write remains scoped by account, workspace,
  and event as applicable.
- Feature screens never bypass the local transaction plus durable outbox write
  path for attendee mutations.
- SecureStore remains the only credential persistence owner. Raw credentials,
  attendee data, identifiers, hashes, cookies, and secrets never enter logs or
  telemetry.
- Server authorization remains mandatory and fail-closed. Mobile permission
  state controls convenience UI only.
- Bearer and cookie authentication may coexist only when both resolve to the
  same user and session.
- Idempotency, version guards, and conflict handling must prevent duplicate or
  silently lost attendee changes across retries and concurrent edits.
- Generated files and migrations are regenerated, never manually patched.

## Error and Recovery Design

Classify failures at their owning boundary and preserve recoverability:

- Network and temporary failures remain retryable without consuming or losing
  pending work.
- Authentication loss pauses sync and clears credentials only when server
  evidence is authoritative; offline expiry preserves cached access.
- Validation, authorization, and not-found failures stay visible and
  actionable instead of retrying forever.
- Ambiguous writes rely on server receipts and retain their operation identity.
- Corrupt or wrong-key local databases require explicit recovery confirmation;
  no silent deletion.
- Failed or conflicting attendee work remains reviewable, retryable, or
  discardable with exact local-state restoration.

## Testing and Verification

For each non-trivial behavior change:

1. Add the smallest regression test that demonstrates the desired behavior.
2. Run it and confirm the expected failure.
3. Implement the minimum fix.
4. Run the focused test and its nearest relevant suite.

Thin JSX composition and trivial formatting changes do not require synthetic
render tests; native UX and accessibility are checked through the documented
manual/native workflow. Final verification includes mobile tests, typecheck,
type coverage, lint, Expo Doctor, benchmark, export, relevant API unit and
integration tests, codegen drift, database migration checks, Knip, AI parity,
repository checks, build, and `git diff --check`. Any unavailable native or
database-backed check is reported explicitly rather than inferred.

## Completion Criteria

- Every hand-written changed file has been reviewed directly or through its
  traced owner flow; generated artifacts have passed their owning drift check.
- No unresolved blocker or major correctness, security, isolation, data-loss,
  or sync finding remains.
- Accepted fixes have focused regression coverage where behavior changed.
- The final diff is shorter or clearer where safe, without speculative layers
  or dependencies.
- All runnable verification gates pass, and unavailable external/native gates
  are listed with exact handoff steps.
