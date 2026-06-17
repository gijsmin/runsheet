# Validation: 0036 - Date-Specific Attendees

Source spec: `./docs/specs/0036-date-specific-attendees.md` (declared status: **approved**)
Task dir: **none** (validated spec ↔ code directly)

## Status

- Implementation status: **Mostly complete** (API + repo + dashboard done; the production data **backfill is unimplemented**)
- Confidence: **High**
- Risk level: **Medium** (the empty backfill silently leaves legacy attendees with no dates → degraded date-scoped assignment/reporting; the "approved" status overstates completeness)

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS; `packages/database` integration PASS incl. `attendee-dates.repo.test.ts` and `attendee-dates.integration.test.ts`.

The runtime feature is well-built: `attendee_dates` join table + repo, `eventDateIds` on create/update with count-rule + same-event validation, a full inline debounced/optimistic date editor on the detail overview, `attendee.dates_updated` activity, date-removal conflict checks, and assign-time date-eligibility — with correct workspace/event isolation. The **central data-migration deliverable — `0006_backfill_attendee_dates.sql` — is an empty no-op** (CQ-1/SEC-1), so pre-existing attendees retain no `attendee_dates`. Plus a confirmed conflict-check bug (revoked/declined items block date removal) and a minor activity-sort inconsistency.

## Scope reviewed

migration `0006_backfill_attendee_dates.sql` + `meta/_journal.json`; `packages/database/src/schema/attendee-dates.ts` + `repositories/attendee-dates.repo.ts` (+ `.test.ts`); `apps/api/src/modules/attendees/{mutations/{create-attendee,update-attendee},activity.ts,fields.ts,helpers/{attendee-dates,assign-eligibility}.ts}`; `core/graphql/loaders/attendee-dates.ts`; dashboard `modules/attendees/components/attendee-detail-page/attendee-detail-dates-section.tsx` + `use-attendee-dates-action.ts`; `attendee-dates.integration.test.ts`; `seed-data/app/attendee-dates.ts`.

## Spec/task implementation matrix

18 Implemented, 1 Missing (backfill), 1 Partial (activity sort). Highlights:

| Item | Status | Evidence |
|---|---|---|
| `attendee_dates` join table + repo (createMany/replaceForAttendee/listReferences) | Implemented | `schema/attendee-dates.ts`; `attendee-dates.repo.ts` |
| `eventDateIds` on create/update (count-rule + same-event validation) | Implemented | `create-attendee.ts`; `update-attendee.ts`; `helpers/attendee-dates.ts` |
| Inline debounced/optimistic date editor on detail overview | Implemented | `attendee-detail-dates-section.tsx` + `use-attendee-dates-action.ts` (DIFF-1: spec said this was a follow-up) |
| `attendee.dates_updated` activity ({event_dates:{from,to}}) | Partial | `activity.ts:122-141` — `from` not date-sorted (DIFF-2) |
| Date removal blocked when active assigned items pinned | Implemented | `update-attendee.ts:200-233` — but blocks revoked/declined too (CQ-2) |
| Assign-item enforces pinned date ∈ attendee's dates | Implemented | `assign-eligibility.ts:202-215` |
| Workspace/event isolation for the date set | Implemented | `fields.ts:89-99`; `helpers/attendee-dates.ts:34-45` |
| **`0006` backfill (show-days-preferred; fallback all dates; ON CONFLICT DO NOTHING; incl. soft-deleted)** | **Missing** | `0006_backfill_attendee_dates.sql:1` is the drizzle placeholder only — no SQL; journaled → runs as no-op (CQ-1/SEC-1) |

## Implementation vs spec differences

- **DIFF-3 (*verified*, implementation likely wrong) — `0006` backfill is an empty no-op.** The spec's core data migration (lines 64-66/83-86/160-163) — link existing attendees to their event's show days (fallback all dates), idempotent, incl. soft-deleted — has **no SQL**; the equivalent logic lives only in the dev seeder (`seed-data/app/attendee-dates.ts`), which doesn't touch production data. **Per the owner directive this is a real must-fix.** **Rec:** ship the idempotent backfill as a **new** migration (`0007`) since `0006` is already journaled (don't edit an applied file). → CQ-1/SEC-1.
- **DIFF-1 — Inline detail date editor IS implemented** (spec said "follow-up"). *Spec outdated* — update §UI Notes.
- **DIFF-2 (*verified*) — Activity `from` list not date-sorted.** `recordAttendeeDatesUpdated` sorts `to` by (startsAt,name,id) but `from` comes back ordered by raw `event_date_id` UUID. *Implementation inconsistency* (spec says "sorted before/after id lists" without specifying date order, so soft). **Rec:** sort `from` with the same comparator. → CQ-3.

## Code quality findings

### Critical — none.

### High
- **CQ-1 (bug, *verified*) — `0006` backfill migration is an empty no-op.** The file contains only the drizzle placeholder comment; it's journaled (`meta/_journal.json:47-53`) so it's recorded as applied while doing nothing. The spec's core data-migration deliverable is unimplemented. **Rec:** add a **new migration (`0007`)** with the idempotent backfill (attendee × event show days, fallback to all event dates when no show day, `ON CONFLICT DO NOTHING`, **no** `deleted_at` filter) + a migration test. *(Severity High as a spec-deliverable gap; the data-consistency consequence is Medium — see SEC-1.)*

### Medium
- **CQ-2 (bug, *verified*) — Date-removal conflict check treats revoked/declined items as blockers.** `assertNoAssignedItemsOnRemovedDates` blocks date removal when **any** non-soft-deleted assigned-item row is pinned to a removed date, with no status filter — so `revoked`/`declined` rows (still non-deleted) also block, contradicting the spec ("active") and the function's own docstring. `update-attendee.ts:200-233`; `assigned-items.repo.ts:61-75`; status enum incl. revoked/declined (`enums/attendees.ts:20-26`). **Rec:** filter conflicts to active statuses (exclude revoked/declined); align the docstring; add a regression test. Small change.

### Low
- **CQ-3 (duplication) — `(startsAt,name,id)` comparator duplicated** in the resolver helper + the loader, and the activity `from` list uses neither (this is how DIFF-2 slipped in). `helpers/attendee-dates.ts:5-13`; `loaders/attendee-dates.ts:7-15`. **Rec:** extract one exported `compareEventDates` and reuse in helper, loader, and the activity from/to sort. Small change.
- **CQ-4 (readability) — Mislabeled JSDoc** on `itemAssignmentScopeAllowsAttendees` ("Guestlist-targeting gate" but it's an assignment-scope predicate). `assign-eligibility.ts:59-81`. **Rec:** fix the comment. Small change. *(Same helper as 0029 CQ-002.)*

## Test coverage findings

- **Existing:** `attendee-dates.integration.test.ts` (add/remove dates, block-on-conflict); `attendee-dates.repo.test.ts`.
- **Missing:** **`packages/database` repo test for `attendee-dates.repo`** named in the spec file-map (`createManyIgnoreConflicts` idempotency, `replaceForAttendee` delete+reinsert, `listReferencesForEventDateIds`); **`attendee.dates_updated` activity metadata** assertion (`{event_dates:{from,to}}` sorted — exactly where DIFF-2 hides; zero `dates_updated` refs in `attendee-activity.integration.test.ts`); **backfill** test (once the real backfill lands — show-days-preferred / no-show-day fallback / idempotency / incl. soft-deleted).
- **Weak:** the integration test always adds a 2nd date in `beforeEach`, so single-date auto-assign and zero-date `[]` paths are only unit-covered; the block-on-conflict test never asserts that removing a *different* date succeeds, nor that a revoked/soft-deleted assignment does **not** block (CQ-2).

## Dead code and duplication

- Duplication: `compareEventDates` ×2 + missing third use in activity (CQ-3). `assign-eligibility` exports some asserts that may be over-exposed now that date logic consolidated.

## Readability, comments, and JSDoc

- `assign-eligibility.ts:59-62` — fix the mislabeled JSDoc (CQ-4).
- `update-attendee.ts:201` — `assertNoAssignedItemsOnRemovedDates` docstring says "active assigned items" but the predicate blocks any non-deleted row (CQ-2).

## Security, permissions, and data consistency

- **SEC-1 (data-consistency) — Medium (*verified*; downgraded from High):** the empty backfill leaves pre-existing multi-date-event attendees with no `attendee_dates`, breaking the invariant that such an attendee has a non-empty date set and silently degrading date-scoped assignment/reporting for legacy data. `resolveAttendeeEventDateIds` enforces ≥1 on create but nothing backfills rows created before 0036. **Rec:** ship the backfill (CQ-1/DIFF-3) before this is considered done.
- **SEC-2 (workspace-isolation) — Low/positive:** the `Attendee.eventDates` resolver re-checks each date's workspaceId/eventId against the parent; assign-time guard checks the date's event/workspace == attendee's; `resolveAttendeeEventDateIds` rejects ids outside the event's set. *(Note: `replaceForAttendee` inserts the resolver-supplied workspaceId without re-deriving from the attendee row, but the resolver always passes `event.workspaceId` for the same attendee, so no cross-workspace write is reachable.)*
- **SEC-3 (race-condition) — Low:** date writes are transactional; `assignItem` locks the attendee before reading dates. Residual: `updateAttendee`'s date change does **not** take the attendee row lock, so a date removal could interleave with a concurrent `assignItem` pinning to that date. Low likelihood/impact (assign re-reads dates under its lock). **Rec:** lock the attendee in `applyAttendeeDateChange` for symmetry.

## Recommended action plan

1. **Must fix (do now):** **CQ-1 / DIFF-3 / SEC-1** — implement the `0006` backfill as real idempotent SQL in a **new migration (`0007`)** (show-days-preferred, fallback to all event dates, `ON CONFLICT DO NOTHING`, no `deleted_at` filter) + a migration test. This is the spec's core deliverable and is currently absent.
2. **Should fix soon:** **CQ-2** — exclude revoked/declined items from the date-removal conflict check (align predicate + docstring + regression test); **DIFF-2/CQ-3** — sort the activity `from` list with the canonical comparator + add an activity-metadata test; add the `packages/database attendee-dates.repo` test named in the spec file-map.
3. **Nice to have:** CQ-4 (fix mislabeled JSDoc); SEC-3 (lock the attendee in `applyAttendeeDateChange`); cover the single-date/zero-date paths end-to-end.
4. **Spec/documentation updates:** DIFF-1 (inline detail date editor is implemented, not a follow-up); **reconcile the "approved" status** — it overstates completeness while the backfill is unimplemented; clarify the Activity Log section that both from/to use (startsAt,name,id) order.

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **CQ-1:** Has `0006` already been applied (recorded in `__drizzle_migrations`) in any shared/staging/prod environment? If yes, the backfill must be a new `0007`; if it has never run anywhere, the body could be filled in place. (Determines the fix shape.)
2. **CQ-2:** Should date-removal block on **only active** assigned items (exclude revoked/declined), or any non-deleted row? Spec says "active"; the code blocks on any non-deleted row.
3. Confirm no current consumer relies on date-scoped rosters (check-in 0035 is unbuilt), so the empty backfill's downstream impact is limited to assignment correctness/reporting rather than active flows.
