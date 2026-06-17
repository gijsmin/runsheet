# Validation: 0035 - Attendee Check-in and Item Issuing

Source spec: `./docs/specs/0035-attendee-check-in-and-item-issuing.md` (declared status: **draft**)
Task dir: **none** (validated spec ↔ code directly; no tasks invented)

## Status

- Implementation status: **Missing** (entire feature unbuilt)
- Confidence: **High**
- Risk level: **Low** (no code exists → no live exposure; unstarted future work, not a regression)

Verification: full grep across schema/enums/repositories/modules/SDL/permissions/activity + tests — **no check-in or item-issuing code exists**. All 29 acceptance criteria are **Missing**. Notably, the codebase contains **negative-guarantee tests that actively assert the feature is absent** (`attendees-schema.integration.test.ts:55-98` asserts the `assigned_items` issuing columns and `issueAssignedItem` SDL are absent; `types.test.ts:80-92` lists `assigned_item.issued` in the "deferred" set) — these pass today and **must be updated in lockstep when 0035 is built**, or CI will fail.

This is a **draft spec with no task directory** — planned-but-unstarted work. Importantly, the **backend slice is unblocked** (table, columns, two enums, repos, six mutations, read surface, permissions, activity) and can proceed now; only the **frontend item-issuing UI hard-serializes after 0034** (in progress) on the shared attendee-detail files. The `assigned_items` full status enum already exists (0029 stored it for future widening), so the data model partially anticipates this.

## Scope reviewed (confirming absence)

`packages/database/src/schema/` (no `check-ins.ts`; `assigned-items.ts` has no issuing columns; index has no check-ins re-export), `enums/` (no `issue_source`/`issued_by_actor_type`), `repositories/` (no `check-ins.repo.ts`; `assigned-items.repo` unextended); `apps/api/src/core/activity/types.ts` (no `checkin.*`/`assigned_item.issued`) + `types.test.ts` (asserts deferred types absent); `core/permissions/{permissions,roles}.constants.ts` (no `checkin` category / `item.issue`; `checkin_staff` = `['event.view','attendee.view']` baseline); `packages/validation/operational-event-permissions.ts` (no new keys); `apps/api/src/modules/attendees/mutations/` (no check-in/issue mutations); `core/graphql/loaders/` (no active-check-in loader); `apps/api/schema/attendee.schema.graphql` (no `CheckIn`/`lifecycleStage`/issuing fields); `attendees-schema.integration.test.ts` (negative-guarantee tests); dashboard `modules/attendees/lib/assigned-items-types.ts` (mock-only issue field).

## Spec/task implementation matrix

29 **Missing**. Representative:

| Item | Status | Evidence |
|---|---|---|
| `check_ins` table (+ partial unique on attendeeId WHERE undone_at IS NULL, indexes) | Missing | no `schema/check-ins.ts` |
| Additive `assigned_items` issuing columns (`issued_at`/`issued_by_actor_type`/`issued_by_actor_id`/`issue_source`) | Missing | `attendees-schema.integration.test.ts:55-68` asserts ABSENT |
| Enums `issue_source` / `issued_by_actor_type` | Missing | grep zero |
| `check-ins.repo.ts` + `assigned-items.repo` issue/undo writes | Missing | no repo |
| `checkInAttendee` / `undoAttendeeCheckIn` mutations | Missing | no files |
| `issueAssignedItem(s)` / `undoIssueAssignedItem(s)` mutations | Missing | `attendees-schema.integration.test.ts:97` asserts SDL absent |
| `CheckIn` type + `Attendee.activeCheckIn` + `Attendee.lifecycleStage` + `AssignedItem.issuedAt/issueSource/issuedBy` | Missing | no SDL |
| `checkin.view/perform/undo` + `item.issue` permission keys + role expansion | Missing | not in catalog; `checkin_staff` baseline unchanged |
| `checkin.performed`/`checkin.undone`/`assigned_item.issued`/`assigned_item.issue_undone` activity | Missing | `types.test.ts:80-92` asserts `assigned_item.issued` deferred |
| Frontend issuing affordances + lifecycle badge | Missing | `assigned-items-types.ts:24-52` mock-only, "owned by future Check-in/Briefing specs" |

## Implementation vs spec differences

DIFF-1…DIFF-5 are all "spec requires X; code has nothing", **expected for a draft/unbuilt spec** (not defects):
- **DIFF-1/DIFF-2/DIFF-3/DIFF-4 — data model / mutations / permissions / activity all absent.** When built, the **negative-guarantee tests must be updated in the same change** (`attendees-schema.integration.test.ts:55-98`, `types.test.ts:80-92`), keeping the order-linkage (0032) assertions intact (CQ-1).
- **DIFF-5 — frontend is the one genuinely blocked slice.** The spec declares a **hard serialization point after 0034** (in progress); the dashboard issue/downloadable model is mock-only. **Backend is NOT blocked** and can proceed independently.

## Code quality findings

### Critical / High / Medium — none (no code).

### Low
- **CQ-1 (architecture) — Negative-guarantee tests will block 0035 and must be updated in lockstep.** `attendees-schema.integration.test.ts:55-98` + `types.test.ts:80-92` actively assert the issuing columns/SDL/activity types are absent. **Rec:** re-scope these to assert the new positive state as part of the 0035 change (keep the `order_id`/order-linkage assertions, which remain 0032-owned).
- **CQ-2 (dead-code) — Dashboard mock-only `AssignedItemIssue`/`AssignedItemDownloadable` view-model fields** have no persistence path; intentional forward-compat for Storybook/helpers. Not accidental dead code. When built, wire them to real persisted fields and add `issuedCount`/`issuableCount` to the simpler `attendee-detail-items` grouper (NOT the richer `assigned-items/` module — the spec calls this out to avoid a second grouping model).

## Test coverage findings

- **Existing:** only negative-guarantee tests (assert absence).
- **Missing:** everything in the spec's test plan — pure predicates + lifecycle precedence table + id-determinism; integration (one-active-check-in race/CONFLICT, undo+re-checkin, pending/declined/soft-deleted rejection, same-event date positive+negative, grouped issue skip-counts, undo-issue clears `issued_*`, orthogonality both directions, forbidden-write-writes-nothing, isolation, archived rejection, activity+denylist, per-mutation permission).
- **Recommended:** the full plan alongside implementation.

## Dead code and duplication

- Dashboard mock-only issue model (CQ-2) — intentional forward-compat, not dead. No duplication introduced (nothing built); when implemented, reuse the simpler attendee-detail-items grouper.

## Readability, comments, and JSDoc

- N/A (no code). The dashboard mock model is clearly commented as forward-compat.

## Security, permissions, and data consistency

All **Low / gap-by-absence** (no live surface; these are requirements for when it's built):
- **SEC-1 (authorization):** required server-side `requireEventPermission` (event-scoped `checkin.perform/undo` + `item.issue`, ownership from the loaded record) is specified but unbuilt.
- **SEC-2 (race-condition):** the **one-active-check-in invariant** is the highest-risk correctness requirement — the spec correctly mandates **both** a partial unique index (undo-aware) **and** an attendee row lock, resolving to a named CONFLICT (never a 500). Must be implemented exactly.
- **SEC-3 (workspace-isolation):** `check_ins` workspace/event isolation + the same-event `event_date_id` boundary (FK can't enforce it) specified but unbuilt.

## Recommended action plan

1. **Must fix before production:** N/A (feature unbuilt). **To ship 0035, build the backend slice now** (unblocked): `check_ins` table + 2 enums + `assigned_items` issuing columns + repos + migration; the six mutations (`checkInAttendee`/`undoAttendeeCheckIn`/`issueAssignedItem(s)`/`undoIssueAssignedItem(s)`) with the prescribed event-scoped auth + single-transaction + `recordActivity` sequence; the read surface (`CheckIn` type, `Attendee.activeCheckIn` via DataLoader + `checkin.view` gate, `Attendee.lifecycleStage` 6-branch precedence, `AssignedItem.issuedAt/issueSource/issuedBy`) + codegen; the 4 permission keys + role expansion + `permissions.constants.test.ts` count bump; the 4 activity types + wrappers; the **one-active-check-in race guard** (partial unique index + attendee lock → CONFLICT); and the full backend test plan. **Re-scope the negative-guarantee tests in lockstep** (CQ-1).
2. **Should fix soon (frontend, after 0034):** item-issuing affordances + derived lifecycle badge on attendee-detail, wiring the mock-only model to real persisted fields. Do **not** parallelize on the shared attendee-detail files while 0034 is in progress.
3. **Nice to have:** generate a task directory (or note spec-direct build) so the work is tracked.
4. **Spec/documentation updates:** add an Approval Record on approval; add an implementation note that the schema/SDL/activity work requires updating the negative-guarantee tests (so the coupling isn't discovered via CI failure).

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **Sequencing:** schedule the **backend slice now** (fully unblocked) ahead of 0034, with the frontend deferred until 0034 ships? The spec permits this backend-full / frontend-issuing-only split.
2. **`item.issue` scope:** the spec records a deliberate deviation — a single `item.issue` key gates **both** issue and undo-issue (narrowing the doc-suggested `checkin.items.revoke_issued`). Confirm this is still accepted, since `docs/domains/check-in.md` outranks the spec per precedence.
3. Confirm no other in-flight spec intends to add `assigned_items` issuing columns (avoid a migration collision; `order_id`/`download_file_id` remain 0032/Briefing-owned).
