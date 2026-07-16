# Mobile Branch Review Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Harden the mobile branch against confirmed offline-sync, account-isolation, access-revocation, conflict-recovery, and local-data-loss defects while removing source and generated-artifact hygiene failures.

**Architecture:** Keep SQLite as the mobile screen source of truth and keep the existing outbox/pull coordinator boundaries. Add small repository predicates and account-ownership checks at the async-to-local-write boundary; do not add services, dependencies, or speculative framework layers. API, database, validation, and generated GraphQL work already reviewed as sound remains unchanged unless its owning verification command exposes drift.

**Tech Stack:** Expo SDK 57, React Native 0.86, React 19, Expo Router, Expo SQLite, Drizzle ORM, gql.tada, urql, Zod, Vitest, Biome, pnpm/Turbo.

## Global Constraints

- Follow `AGENTS.md`, `docs/ai/ENTRYPOINTS.md`, `docs/dev/operating-manual.md`, and `apps/mobile/AGENTS.md`.
- Read the exact Expo SDK 57 documentation for every Expo API touched before editing mobile code.
- Preserve SQLite-first reads, transaction-plus-outbox writes, SecureStore credential ownership, and server-side authorization.
- Do not add dependencies, product scope, service layers, or future-facing abstractions.
- Never hand-edit `apps/mobile/src/db/migrations/**`, GraphQL generated files, route trees, backend migrations, persisted-operation manifests, or `pnpm-lock.yaml`; use their owning generators.
- Keep logs and telemetry free of credentials, attendee data, identifiers, hashes, cookies, and secrets.
- Use pure Vitest tests for mobile logic; do not introduce a React render-test stack.
- Run each regression test red before the implementation and green after it.

---

### Task 1: Startup and Cached-Permission Hygiene

**Files:**
- Create: `apps/mobile/src/features/events/repositories/event-repository.test.ts`
- Modify: `apps/mobile/src/features/events/repositories/event-repository.ts`
- Modify: `apps/mobile/src/features/events/hooks/use-event-permissions.ts`
- Modify: `apps/mobile/src/db/provider.tsx`
- Modify: `apps/mobile/src/db/use-local-query.ts`

**Interfaces:**
- Consumes: `permissionKeyArraySchema` from `@runsheet/validation`.
- Produces: `parsePermissions(json: string): readonly string[]`; the DB bridge is registered in a layout effect before `AuthProvider` passive bootstrap effects run.

- [ ] **Step 1: Add the permission parser regression test**

```ts
import { describe, expect, it } from "vitest";
import { parsePermissions } from "./event-repository";

describe("parsePermissions", () => {
  it("accepts string arrays and rejects malformed or wrong-shaped JSON", () => {
    expect(parsePermissions('["attendee.view"]')).toEqual(["attendee.view"]);
    expect(parsePermissions('{"permission":"attendee.view"}')).toEqual([]);
    expect(parsePermissions("not-json")).toEqual([]);
  });
});
```

- [ ] **Step 2: Run the focused test and confirm the wrong-shaped case fails**

Run: `pnpm --filter @runsheet/mobile test -- src/features/events/repositories/event-repository.test.ts`

Expected: FAIL because `parsePermissions` is not exported and valid non-array JSON is accepted by the cast.

- [ ] **Step 3: Validate cached permission JSON once and reuse the parser**

In `event-repository.ts`, replace the cast with:

```ts
import { permissionKeyArraySchema } from "@runsheet/validation";

export const parsePermissions = (json: string): readonly string[] => {
  try {
    const parsed = permissionKeyArraySchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
};
```

In `use-event-permissions.ts`, import `parsePermissions` and return `parsePermissions(query.data ?? "[]")` instead of parsing and casting again.

- [ ] **Step 4: Register the account-cache bridge before passive auth bootstrap and remove binary source bytes**

In `provider.tsx`, use React's `useLayoutEffect` for bridge registration. In `use-local-query.ts`, preserve the same runtime NUL delimiter using the escaped source spelling in both calls:

```ts
const scopesKey = scopes.join("\0");
// ...
scopesKey.length > 0 ? (scopesKey.split("\0") as InvalidationScope[]) : []
```

This is a source-hygiene edit, not a behavior change; verify it with lint, typecheck, and `file`/`git diff --check` rather than a synthetic render test.

- [ ] **Step 5: Run focused and static checks**

Run:

```bash
pnpm --filter @runsheet/mobile test -- src/features/events/repositories/event-repository.test.ts
pnpm --filter @runsheet/mobile typecheck
pnpm --filter @runsheet/mobile lint
file apps/mobile/src/db/use-local-query.ts
```

Expected: the test, typecheck, and lint pass; `file` reports text source rather than binary/data.

- [ ] **Step 6: Commit**

```bash
git add apps/mobile/src/db/provider.tsx apps/mobile/src/db/use-local-query.ts apps/mobile/src/features/events/hooks/use-event-permissions.ts apps/mobile/src/features/events/repositories/event-repository.ts apps/mobile/src/features/events/repositories/event-repository.test.ts
git commit -m "fix(mobile): harden startup cache reads"
```

### Task 2: Cross-Account Sync Cancellation and Scoped Access Eviction

**Files:**
- Modify: `apps/mobile/src/db/maintenance.ts`
- Modify: `apps/mobile/src/sync/pull-runner.ts`
- Modify: `apps/mobile/src/sync/pull-runner.test.ts`
- Modify: `apps/mobile/src/sync/push-runner.ts`
- Modify: `apps/mobile/src/sync/push-runner.test.ts`
- Modify: `apps/mobile/src/sync/sync-coordinator.ts`
- Create: `apps/mobile/src/sync/sync-coordinator.test.ts`
- Modify: `apps/mobile/src/sync/sync-triggers.tsx`

**Interfaces:**
- Produces: `isLocalDataOwnedBy(db: AppDb, accountId: string): boolean`.
- Changes: `runPull(...)` and `runWorkspacePull(...)` return `Promise<boolean>`, where `false` means the scope became stale before a local write and the caller must stop the run without showing an error.
- Preserves: `runPush(...)` returns `PushSummary`; a stale account exits without acknowledging an old response or updating new-account status.

- [ ] **Step 1: Add pull and push regressions for an account switch during a request**

Add a pull test that calls `ensureAccountIsolation(db, "user-1")`, switches to `user-2` inside `fetchEventScope`, returns an old-account response, and expects `runPull` to return `false` with no old event or attendee written.

Add a push test whose `createAttendee` callback switches to `user-2`, creates a new-user local attendee using the same local id, then returns the old user's server node. Assert the new-user attendee still has `serverId: null`, its name is unchanged, and its new outbox row remains queued.

Core assertions:

```ts
expect(await runPull(db, transport, pullScope)).toBe(false);
expect(db.select().from(events).all()).toEqual([]);

await runPush(db, transport, scope);
expect(db.select().from(attendees).all()).toEqual([
  expect.objectContaining({ accountId: "user-2", name: "New account", serverId: null }),
]);
expect(db.select().from(outboxOperations).all()).toHaveLength(1);
```

- [ ] **Step 2: Run the two focused suites and confirm the stale response is applied**

Run: `pnpm --filter @runsheet/mobile test -- src/sync/pull-runner.test.ts src/sync/push-runner.test.ts`

Expected: FAIL because runners currently write/ack after the account isolation wipe.

- [ ] **Step 3: Add the account-ownership predicate and guard every post-await write**

In `maintenance.ts`, read `app_meta.last_user_id` and return true only when it is absent or equals `accountId`:

```ts
export const isLocalDataOwnedBy = (db: AppDb, accountId: string): boolean => {
  const owner = db
    .select({ value: appMeta.value })
    .from(appMeta)
    .where(eq(appMeta.key, LAST_USER_KEY))
    .all()[0]?.value;
  return owner === undefined || owner === null || owner === accountId;
};
```

Check it after each awaited transport call and before the following SQLite mutation in both pull runners. Return `false` on mismatch and `true` only after completing the requested pull. In `runPush`, check before dispatch begins and immediately after `await dispatch(...)`; on mismatch, return without `acknowledge` or status-count writes.

- [ ] **Step 4: Add coordinator regressions for revocation scope**

Mock connectivity as online and the pull runners with Vitest. Cover these cases:

```ts
it("evicts a whole workspace when workspace refresh is forbidden", async () => {
  vi.mocked(runWorkspacePull).mockRejectedValueOnce(
    new AppError({ category: "forbidden", message: "revoked" }),
  );
  await runSync(scope, "manual");
  expect(evictWorkspaceData).toHaveBeenCalledWith(db, scope.workspaceId);
  expect(evictEventData).not.toHaveBeenCalled();
});

it("evicts only the event when event refresh is forbidden", async () => {
  vi.mocked(runWorkspacePull).mockResolvedValueOnce(true);
  vi.mocked(runPull).mockRejectedValueOnce(
    new AppError({ category: "forbidden", message: "revoked" }),
  );
  await runSync(scope, "manual");
  expect(evictEventData).toHaveBeenCalledWith(db, scope.eventId);
  expect(evictWorkspaceData).not.toHaveBeenCalled();
});
```

- [ ] **Step 5: Run the coordinator regression and confirm workspace revocation evicts only the event**

Run: `pnpm --filter @runsheet/mobile test -- src/sync/sync-coordinator.test.ts`

Expected: FAIL because the current outer catch cannot tell which pull was forbidden.

- [ ] **Step 6: Make single-flight account-aware and evict at the failing boundary**

Include `scope.accountId` in `scopeKey`. Stop a stale-account run without
touching the shared status store. When an owned event pull returns false (the
active-create guard added in Task 3), restore `phase: "idle"` and
`progress: null` without advancing `lastSyncAt`. Wrap workspace pull and event
pull separately so a forbidden workspace error calls `evictWorkspaceData`,
while a forbidden event error calls `evictEventData`; emit `workspaces`,
`events:<workspaceId>`, `attendees:<eventId>`, and `outbox` invalidations for
the data actually removed. Keep one outer error-status path.

Change the foreground callback in `sync-triggers.tsx` to refresh bootstrap before triggering sync:

```ts
if (next === "active") {
  void refetchBootstrap().then(() => triggerRef.current("foreground"));
}
```

Include `refetchBootstrap` in that effect's dependencies.

- [ ] **Step 7: Run isolation, coordinator, account-cache, and static checks**

Run:

```bash
pnpm --filter @runsheet/mobile test -- src/sync/pull-runner.test.ts src/sync/push-runner.test.ts src/sync/sync-coordinator.test.ts src/db/db-foundation.test.ts
pnpm --filter @runsheet/mobile typecheck
pnpm --filter @runsheet/mobile lint
```

Expected: all pass.

- [ ] **Step 8: Commit**

```bash
git add apps/mobile/src/db/maintenance.ts apps/mobile/src/sync/pull-runner.ts apps/mobile/src/sync/pull-runner.test.ts apps/mobile/src/sync/push-runner.ts apps/mobile/src/sync/push-runner.test.ts apps/mobile/src/sync/sync-coordinator.ts apps/mobile/src/sync/sync-coordinator.test.ts apps/mobile/src/sync/sync-triggers.tsx
git commit -m "fix(mobile): isolate in-flight sync"
```

### Task 3: Ambiguous Create Reconciliation and Broken-Outbox Classification

**Files:**
- Modify: `apps/mobile/src/sync/outbox-repository.ts`
- Modify: `apps/mobile/src/sync/pull-runner.ts`
- Modify: `apps/mobile/src/sync/pull-runner.test.ts`
- Modify: `apps/mobile/src/sync/push-runner.ts`
- Modify: `apps/mobile/src/sync/push-runner.test.ts`

**Interfaces:**
- Produces: `hasActiveAttendeeCreate(db, scope): boolean`, scoped by account, workspace, event, operation type, and `pending`/`inflight` status.
- Preserves: `runPull(...) => Promise<boolean>`; `false` also means an active local create makes a pull unsafe until its idempotent replay is acknowledged or terminal.

- [ ] **Step 1: Add a lost-create-response regression**

Create a local attendee, leave its create pending as if the server committed but the response was lost, then call `runPull` with a transport that would return the committed server attendee. Assert the pull returns false, `fetchEventScope` is not called, and exactly one local attendee remains. Mark the operation `failed`, call again, and assert the pull proceeds because terminal creates cannot have committed successfully under the modeled validation failure.

- [ ] **Step 2: Add a missing-server-id outbox regression**

Convert a seeded create operation into an `ATTENDEE_UPDATE` with a valid update payload but no `entityServerId`, run push, and assert:

```ts
expect(transport.updateAttendee).not.toHaveBeenCalled();
expect(db.select().from(outboxOperations).all()[0]).toMatchObject({
  status: "needs_review",
  lastErrorCategory: "localDbFailure",
});
```

- [ ] **Step 3: Run focused tests and confirm both failures**

Run: `pnpm --filter @runsheet/mobile test -- src/sync/pull-runner.test.ts src/sync/push-runner.test.ts`

Expected: the pull contacts the transport and the missing server id is misclassified as retryable offline work.

- [ ] **Step 4: Block event pulls behind active creates**

Implement `hasActiveAttendeeCreate` with the existing `outbox_operations` table and Drizzle predicates. Call it at the start of event `runPull`, before any network request, and return false when it matches. Do not block workspace overview refreshes or pulls behind `failed`/`needs_review` creates.

- [ ] **Step 5: Classify missing server ids as corrupt local outbox data**

Replace the plain `Error` with:

```ts
new AppError({
  category: "localDbFailure",
  code: "CORRUPT_OUTBOX_DATA",
  message: "A queued change is missing its server id and needs review",
  details: { reason: "CORRUPT_OUTBOX_DATA", operation: operation.type },
});
```

The existing classification maps `localDbFailure` to `needs_review`, so no new retry policy is introduced.

- [ ] **Step 6: Run focused and full mobile unit tests**

Run:

```bash
pnpm --filter @runsheet/mobile test -- src/sync/pull-runner.test.ts src/sync/push-runner.test.ts
pnpm --filter @runsheet/mobile test
```

Expected: all pass.

- [ ] **Step 7: Commit**

```bash
git add apps/mobile/src/sync/outbox-repository.ts apps/mobile/src/sync/pull-runner.ts apps/mobile/src/sync/pull-runner.test.ts apps/mobile/src/sync/push-runner.ts apps/mobile/src/sync/push-runner.test.ts
git commit -m "fix(mobile): protect ambiguous creates"
```

### Task 4: Full-Snapshot Deletion Conflicts

**Files:**
- Modify: `apps/mobile/src/sync/conflict-repository.ts`
- Modify: `apps/mobile/src/features/attendees/repositories/attendee-conflict-actions.ts`
- Modify: `apps/mobile/src/features/attendees/repositories/attendee-repository.ts`
- Modify: `apps/mobile/src/features/attendees/repositories/attendee-repository.test.ts`
- Modify: `apps/mobile/src/sync/conflict-flow.test.ts`

**Interfaces:**
- Extends: `ConflictSnapshot` with optional `deleted: true`, used when a full-snapshot absence proves deletion but provides no server deletion timestamp.
- Preserves: tombstones with a real `deletedAt`; both markers take the same authoritative-delete recovery path.

- [ ] **Step 1: Strengthen the sweep regression**

Extend `sweepAbsentAttendees`' dirty-row test to assert `syncStatus === "conflict"`, one unresolved conflict exists, parsed fields equal `["__deleted__"]`, the snapshot contains `{ deleted: true }`, and resolving with `resolveConflictTakeServer` deletes the local attendee.

- [ ] **Step 2: Run the focused tests and confirm no conflict record exists**

Run: `pnpm --filter @runsheet/mobile test -- src/features/attendees/repositories/attendee-repository.test.ts src/sync/conflict-flow.test.ts`

Expected: FAIL because the sweep currently sets only `deletedRemotely`.

- [ ] **Step 3: Record a resolvable deletion conflict for every dirty swept row**

Select each stale row's account/workspace/event/name/email fields, list its outbox operations, and call:

```ts
recordConflict(tx, {
  accountId: row.accountId,
  workspaceId: row.workspaceId,
  eventId: row.eventId,
  entityLocalId: row.id,
  fields: ["__deleted__"],
  serverSnapshot: { deleted: true },
  localSnapshot: { name: row.name, email: row.email },
  outboxOperationIds: operations.map((operation) => operation.id),
});
```

Set `deletedRemotely: 1` and `syncStatus: "conflict"` on the same row inside the transaction. Add `deleted: z.literal(true).optional()` to the persisted snapshot schema and make take-server delete when `snapshot.deleted === true || snapshot.deletedAt !== undefined`.

- [ ] **Step 4: Run attendee, conflict, and push suites**

Run:

```bash
pnpm --filter @runsheet/mobile test -- src/features/attendees/repositories/attendee-repository.test.ts src/sync/conflict-flow.test.ts src/sync/push-runner.test.ts
pnpm --filter @runsheet/mobile typecheck
```

Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/src/sync/conflict-repository.ts apps/mobile/src/features/attendees/repositories/attendee-conflict-actions.ts apps/mobile/src/features/attendees/repositories/attendee-repository.ts apps/mobile/src/features/attendees/repositories/attendee-repository.test.ts apps/mobile/src/sync/conflict-flow.test.ts
git commit -m "fix(mobile): surface snapshot deletions"
```

### Task 5: Atomic Local Event Removal

**Files:**
- Modify: `apps/mobile/src/features/events/repositories/event-repository.ts`
- Modify: `apps/mobile/src/features/events/repositories/event-repository.test.ts`
- Modify: `apps/mobile/src/app/(protected)/account/sync.tsx` (the `(tabs)` group no longer exists)

**Interfaces:**
- Changes: `removeLocalEventData(db: AppDb, eventId: string): boolean`; true means data was removed, false means queued intent exists and nothing changed.

- [ ] **Step 1: Add a repository-level queued-intent regression**

Seed a local attendee plus outbox create, call `removeLocalEventData`, and assert it returns false while both rows remain. Delete the operation, call again, and assert it returns true and the attendee is removed.

- [ ] **Step 2: Run the repository test and confirm queued intent is deleted**

Run: `pnpm --filter @runsheet/mobile test -- src/features/events/repositories/event-repository.test.ts`

Expected: FAIL because the current transaction relies on a UI precheck and cascades the outbox row.

- [ ] **Step 3: Move the final safety check into the deletion transaction**

Inside `removeLocalEventData`, select one `outboxOperations.id` for the event. Return false before any delete when it exists; otherwise perform the current deletions and return true. Update the comment to state the enforced invariant.

In the Sync screen, close the dialog, call the function, and emit deletion invalidations only when it returns true. The existing local query will disable the action once the raced outbox invalidation arrives.

- [ ] **Step 4: Run the repository, mobile, type, and lint checks**

Run:

```bash
pnpm --filter @runsheet/mobile test -- src/features/events/repositories/event-repository.test.ts
pnpm --filter @runsheet/mobile test
pnpm --filter @runsheet/mobile typecheck
pnpm --filter @runsheet/mobile lint
```

Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/src/features/events/repositories/event-repository.ts apps/mobile/src/features/events/repositories/event-repository.test.ts 'apps/mobile/src/app/(protected)/account/sync.tsx'
git commit -m "fix(mobile): preserve queued event work"
```

### Task 6: Generated Artifacts, Full Verification, and Final Review

**Files:**
- Regenerate only if owning commands change them: `apps/mobile/src/db/migrations/**`, `apps/mobile/graphql-env.d.ts`, `apps/api/src/core/graphql/persisted-operations.mobile.generated.json`, API GraphQL outputs.
- Modify if verification text changed: `docs/architecture/mobile-app.md`, `apps/mobile/README.md`, `docs/specs/0040-mobile-companion-app.md`.

**Interfaces:**
- Consumes: all task outputs above.
- Produces: a clean branch diff with generated artifacts synchronized to source and no unresolved major review finding.

- [ ] **Step 1: Regenerate mobile Drizzle artifacts through their owner**

Run: `pnpm --filter @runsheet/mobile db:generate`

Expected: Drizzle reports no schema drift or rewrites its generated migration bundle cleanly. Do not patch the generated bundle by hand. Run `git diff --check`; the pre-existing trailing whitespace in `migrations.js` must be gone. If Drizzle does not rewrite the bundle, remove only the generated `migrations.js`, rerun the same generator, and inspect that the reconstructed bundle references every journal entry.

- [ ] **Step 2: Run focused mobile verification**

Run:

```bash
pnpm --filter @runsheet/mobile test
pnpm --filter @runsheet/mobile typecheck
pnpm --filter @runsheet/mobile type-coverage
pnpm --filter @runsheet/mobile lint
pnpm --filter @runsheet/mobile run doctor
pnpm --filter @runsheet/mobile benchmark
pnpm --filter @runsheet/mobile export
```

Expected: all pass; benchmark remains below the documented 50 ms list/search p95 and 250 ms merge p95 budgets; Expo exports iOS and Android bundles.

- [ ] **Step 3: Run generated-code and repository verification**

Run:

```bash
pnpm codegen:check
pnpm db:check
pnpm check:source-boundaries
pnpm knip
pnpm ai:check
pnpm verify:fast
git diff --check
git status --short
```

Expected: all checks pass; status shows only intentional reviewed changes.

- [ ] **Step 4: Run affected backend and shared-package tests**

Run:

```bash
pnpm --filter @runsheet/api test
pnpm --filter @runsheet/database test
pnpm --filter @runsheet/validation test
```

Then run available integration coverage for mobile auth, idempotency, and change feed using the repo's standard `pnpm test:integration` setup. If the required disposable Postgres environment is not configured, report that exact unavailable gate without reading environment files or secrets.

- [ ] **Step 5: Re-review the complete diff against `main`**

Inspect:

```bash
git diff --stat main...HEAD
git diff --check main...HEAD
git diff --name-status main...HEAD
git log --oneline main..HEAD
```

Confirm authorization and workspace scoping remain server-side, generated changes came from generators, no secret-bearing file was added, no unrelated behavior was introduced, and every accepted regression has a focused test. Search for forbidden markers with `rg -n "TO[D]O|FIXME|HACK|ponytail:"` in modified handwritten source and classify every match before completion.

- [ ] **Step 6: Update docs only for behavior that changed materially**

If the architecture or README currently claims that pulls always run after pushes, add one sentence that event pulls pause behind unresolved active creates to avoid ambiguous-write duplication. If the existing docs already describe that invariant at the necessary level, leave them unchanged.

- [ ] **Step 7: Commit generated/doc cleanup if present**

```bash
git add apps/mobile/src/db/migrations apps/mobile/graphql-env.d.ts apps/api/src/core/graphql/persisted-operations.mobile.generated.json apps/api/generated docs/architecture/mobile-app.md apps/mobile/README.md docs/specs/0040-mobile-companion-app.md
git diff --cached --quiet
git commit -m "chore(mobile): refresh verified artifacts"
```

Skip the commit command when the preceding check exits successfully because no
generated or documentation cleanup is staged.

- [ ] **Step 8: Record final evidence**

Capture the exact pass/fail result for every command, the final commit list, remaining non-blocking findings, and any unavailable native/manual or database-backed verification. Do not claim a gate passed unless its final invocation completed successfully.
