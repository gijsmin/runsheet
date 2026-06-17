# Validation: 0029 - Attendees, Custom Field Values and Basic Item Assignment

Source spec: `./docs/specs/0029-attendees-custom-field-values-and-basic-item-assignment.md` (declared status: draft)
Task dir: `./docs/tasks/0029-attendees-custom-field-values-and-basic-item-assignment/` (19 tasks)

## Status

- Implementation status: **Complete** (foundation; later slices 0032/0034/0036 landed on top)
- Confidence: **High**
- Risk level: **Low**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `attendees-permissions.integration.test.ts`; `packages/database` integration PASS incl. `attendees.repo`, `attendees.connection.repo`, `attendee-subrecords.repo` integration tests.

A large, well-built, well-tested foundation: attendee CRUD + status, `display_number` allocation (advisory lock + max+1, race-safe, never reused after soft-delete), deterministic grouped cursor, custom-field values (change-aware, audit-redacted), related attendees, item assignment, guestlist-move + required-field validation, and a strong server-side authorization/isolation chain. The notable item is **not a defect** but a behavior change: the **0032 assigned-item review lifecycle landed early**, so internal assign now defaults to **pending** (not 0029's "approved"), and Event Guestlist Manager gained `item.approve` — both warrant explicit product ratification.

## Scope reviewed

`packages/database/src/schema/{attendees,attendee-custom-field-values,attendee-remarks,related-attendees,assigned-items}.ts` + repos (+ `attendees/{numbering,read}`, `cursor`); `apps/api/src/modules/attendees/**` (createAttendee/updateAttendee/approve/decline/softDelete/restore; setAttendeeCustomFieldValues; assign/approve/decline/revoke/restore-assigned-items; related; remarks; helpers/{access,references,assign-eligibility,custom-field-audit,set-values}); `attendees-permissions.integration.test.ts`, `attendees.repo`/`attendees.connection.repo`/`attendee-subrecords.repo` integration tests, `attendee-activity.integration.test.ts`, `attendees-schema.integration.test.ts`; dashboard `modules/attendees/**`.

## Spec/task implementation matrix

32 Implemented, 4 Different, 1 Missing (order linkage, deferred to 0032). Highlights:

| Item | Status | Evidence |
|---|---|---|
| Attendee CRUD + status pending/approved/declined; soft-delete/restore | Implemented | `mutations/*`; status surface excludes issued/checked-in |
| `display_number` server-allocated (advisory lock + max+1, never reused) | Implemented | `attendees/numbering.ts:8-26`; race test `attendees.repo.integration.test.ts:102` |
| Deterministic grouped cursor (statusOrder, displayNumber, id) | Implemented | `cursor` + `attendees.connection.repo` |
| Custom-field values (change-aware; only rejects clearing a filled required field) | Implemented | `helpers/set-values.ts` |
| Guestlist move preserves CF values + requires valid required fields on target | Implemented | `references.ts`; `create-attendee.ts requireTargetGuestlist` |
| Related attendees (directed pair) | Implemented | unique on (attendee, related) — DIFF-006 |
| Item assignment | Different | now defaults **pending** + full review lifecycle (DIFF-001) |
| CF-value activity governed by `audit_visibility` + denylist; remark body never audited | Implemented | `helpers/custom-field-audit.ts`; tests |
| `attendee_notes` → `attendee_remarks` | Different | renamed (0034) — DIFF-002 |
| `attendee_dates` + eventDateIds | Different | added (0036) — DIFF-003 |
| Detail surface (drawer route, 4 tabs) | Different | master-detail aside + `$guestlistSlug/$attendeeId/{-$tab}` (DIFF-004) |
| order linkage (`attendees.order_id`/`assigned_items.order_id`) | **Missing** (deferred) | named 0032 dependency — verified info-only |

## Implementation vs spec differences

- **DIFF-001 (*needs product ratification*) — 0032 assigned-item review lifecycle landed early.** `assignItem` defaults to `approvalIntent PENDING_REVIEW` → status **pending** (0029 said internal assign → **approved**), and the full `approve/decline/revoke/restore-assigned-items` mutations + `item.approve` key + `assigned_item.*` activity exist. Coherent + tested + backed by `docs/domains/items.md`. **Per the owner directive (code is source of truth, but a behavior change needs sign-off):** ratify that internal assign should be review-first (pending) rather than approved-by-default, and update spec 0029 / note in 0032. Don't revert.
- **DIFF-005 (*needs product ratification*) — Event Guestlist Manager seeded with `item.approve`** (`roles.constants.ts:89`), widening the role beyond 0029's intent (approve/decline reserved to Event Manager / Owner / Admin). Consequence of DIFF-001. Confirm or remove.
- **DIFF-002 — Notes→Remarks rename** (0034). *Spec superseded.*
- **DIFF-003 — `attendee_dates` + date-specific behavior** (0036). *Spec foundation predates 0036.*
- **DIFF-004 — Detail uses a master-detail aside + `$guestlistSlug/$attendeeId/{-$tab}` route**, not the spec's `{-$drawerSegment}` drawer. *Both acceptable* — UX intent met (4-tab set, focus return). Update spec UI Notes.
- **DIFF-006 — Related-attendee duplicate guard is directional** (A→B rejected, but B→A allowed). *Literally spec-compliant* — if a single bidirectional relationship is intended, add a normalized (least,greatest) unique. Low.

## Code quality findings

### Critical / High / Medium — none.

### Low
- **CQ-001 (naming) — Legacy `note_id` metadata key + `note` vocabulary on remark activity** after the rename (`activity.ts:168-180`; `references.ts:21-49 ResolvedAttendeeRemark.note`). **Rec:** rename to `remark_id`/`remark` (coordinate with 0034 — see that report's CQ-2). Small change.
- **CQ-002 (readability) — `assign-eligibility.ts` keeps a local predicate + exported assert with a copy-paste-mismatched JSDoc** (the local fn's doc says "guestlist targeting" but it checks assignment scope). `:59-81`. **Rec:** fix the JSDoc; inline if the local form is unused externally. Small change.
- **CQ-003 (duplication) — `valuesEqual`/`isEmptyValue` duplicated** across `set-values.ts:16-29` and `custom-field-audit.ts:49-73`. **Rec:** extract one shared helper. Small change.
- **CQ-004 (performance) — `assignItem` records one activity row per unit in a loop** (up to 250 sequential inserts for a quantity-250 assign). `assign-item.ts:100-114`. **Rec:** batched multi-row insert if large assigns become common; otherwise document the per-unit audit-fidelity design. Small change.

## Test coverage findings

- **Existing (strong):** `attendees-permissions.integration.test.ts` (FORBIDDEN paths + cross-workspace isolation); `attendees.repo`/`attendees.connection.repo`/`attendee-subrecords.repo` integration (numbering race, cursor grouping, sub-records); `attendee-activity.integration.test.ts` (CF-value redaction); `attendees-schema.integration.test.ts` (input strictness — rejects source/status/order/display).
- **Missing/weak:** no assertion that internal assign defaults to status=**approved** per 0029 (the existing test asserts the **opposite** — "pending by default" — reflecting the 0032 change; if 0029's approved-default is reinstated this test must flip). **This means the 0029 acceptance criterion is no longer guarded** — flag for product confirmation (DIFF-001).
- **Recommended:** once DIFF-001 is ratified, lock the chosen default with an explicit test; add a single-flow display-number cross-event-vs-cross-workspace scenario.

## Dead code and duplication

- Duplication: value-equality helpers (CQ-003); local vs exported scope predicate (CQ-002).

## Readability, comments, and JSDoc

- `activity.ts:168-180` / `references.ts:21-49` — align `note`→`remark` naming (CQ-001, with 0034).
- `assign-eligibility.ts:59-69` — fix the mismatched JSDoc (CQ-002).

## Security, permissions, and data consistency

All **Low / positive**:
- **SEC-001 (authorization):** consistent backend-authoritative chain — workspace/event derived from the loaded entity (never client input); `requireEventPermission` unions workspace-role ∪ event-membership; per-field read guards; FORBIDDEN + cross-workspace paths tested.
- **SEC-002 (workspace-isolation):** denormalized workspace_id/event_id re-checked against the resolved attendee; cross-event guestlist + related-attendee rejected.
- **SEC-003 (validation):** `display_number` server-allocated only; inputs reject source/status/order/display (`.strict()` + SDL).
- **SEC-004 (data-consistency):** CF activity metadata never stores option ids/tokens/secrets; display values label-mapped + read-redacted by permission; remark body never audited.
- **SEC-005 (race-condition):** `display_number` serialized by advisory lock + max+1; soft-delete/restore use `lockById`; concurrency test passes.

## Recommended action plan

1. **Must fix before production:** none (the substantive items are product ratifications, not defects).
2. **Should fix soon:** **ratify DIFF-001 + DIFF-005** (internal-assign default = pending vs approved; Guestlist Manager `item.approve`) and update the spec/role docs + lock the chosen default with a test; reconcile DIFF-004 (route shape) in the spec.
3. **Nice to have:** CQ-001 (remark naming, with 0034), CQ-002 (JSDoc), CQ-003 (shared value helper), CQ-004 (batched activity insert).
4. **Spec/documentation updates:** record that the assigned-item review lifecycle (0032) + remarks (0034) + date-specific attendees (0036) landed on top of this foundation; update §UI Notes to the as-built route; update the seeded-role table for `item.approve`.

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **DIFF-001:** Should internal staff item assignment default to **approved** (spec 0029) or **pending/review-first** (as implemented after 0032)?
2. **DIFF-005:** Should Event Guestlist Manager be able to approve/decline/revoke assigned items (`item.approve` is now seeded to that role), or should `item.approve` be reserved?
3. **DIFF-006:** Are related-attendee links intended to be directed (A→B independent of B→A, as built) or a single bidirectional relationship?
4. **DIFF-004:** Is the `$guestlistSlug`-scoped route + master-detail aside the intended final UX, superseding the spec's `{-$drawerSegment}` drawer?
