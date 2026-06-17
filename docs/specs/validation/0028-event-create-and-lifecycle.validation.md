# Validation: 0028 - Event Create and Lifecycle

Source spec: `./docs/specs/0028-event-create-and-lifecycle.md` (declared status: in progress)
Task dir: `./docs/tasks/0028-event-create-and-lifecycle/` (01–16)

## Status

- Implementation status: **Mostly complete**
- Confidence: **High**
- Risk level: **Low**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `events/resolvers.integration.test.ts` (atomic create + rollback + lifecycle); `packages/validation/create-event.test.ts`.

The atomic create transaction is well-built and verified: event + dates + guestlists + items + joins + activity + draft→active all in **one transaction**, with rollback proven on a duplicate-guestlist conflict; index-based references, duplicate/range/overlap/show-day validation, all-guestlists semantics, and `event.create` gating + workspace isolation are correct. One real gap: the **per-item guestlist-targeting UI is missing** despite full backend support (Task 10), so created items are always "all guestlists" (CQ-1, confirmed). Plus dead form-slug state and a couple of test gaps.

## Scope reviewed

`packages/validation/events/setup.ts` (+ `create-event.test.ts`); `apps/api/src/modules/events/mutations/{create-event,create-event/{event-draft,setup-rows},archive-event,restore-event,delete-event,activate-event}.ts`; `helpers/permissions.ts`; dashboard `modules/events/create-event/{create-event-page, components/{event-create-basics-section,event-create-dates-section,event-create-items-section,event-create-item-row,applies-to-control,create-event-footer}, lib/{create-event-payload,create-event-readiness}}`; `event-danger-zone-section.tsx` + `lib/event-lifecycle-actions.ts`; `i18n/events.ts`; tests above.

## Spec/task implementation matrix

All tasks/ACs **Implemented** except Task 10 (items UI) **Partial** and Task 15 (tests) **Partial**; Task 13 **Different** (placement). Highlights:

| Item | Status | Evidence |
|---|---|---|
| Task 02: `createEventInputSchema` setup payload + refinements | Implemented | `setup.ts:90-179`; `create-event.test.ts:21-281` |
| Task 03: atomic `createEvent` returns ACTIVE | Implemented | `create-event.ts:27-118` (one tx: draft→dates→guestlists→items→active→activity→recompute) |
| Atomic rollback on inner failure | Implemented | `resolvers.integration.test.ts:272-295` (no event row after duplicate-guestlist CONFLICT) |
| Index-based date/guestlist references | Implemented | `setup-rows.ts:176-191`; `create-event-payload.ts:13-65` |
| Duplicate-index + out-of-range rejection | Implemented | `setup.ts:121-177`; test `:369-449` |
| Date overlap rejection | Implemented | `setup-rows.ts:44-52` | no create-path overlap rollback test (gap) |
| Show-day requirement | Implemented | `setup.ts:102-108`; test `:373-384` |
| All-guestlists semantics when indices empty | Implemented | `setup-rows.ts:184-191`; test `:451-500` |
| `event.create` gate + workspace isolation (NOT_FOUND) | Implemented | `create-event.ts:30`; test `:297-329` |
| `event.activated` activity on create + activate path | Implemented | `create-event.ts:104`; `activate-event.ts:38` |
| Lifecycle archive/restore/delete + `assertEventEditable` | Implemented | `archive/restore/delete-event.ts`; test `:565-584` |
| Task 05/06: create document + hooks + route + replace-nav | Implemented | `use-create-event.ts`; `create-event-page.tsx:52-69` |
| **Task 10: items section incl. guestlist targeting** | **Partial** | `event-create-item-row.tsx` has no guestlist multi-select; `guestlistRowIds` always `[]` (`event-create-items-section.tsx:124`) |
| Task 11: readiness states + footer enable | Implemented | `create-event-readiness.ts`; `create-event-footer.tsx:57,81` |
| Task 13: lifecycle actions surface | Different | `EventDangerZoneSection` on Settings → General (spec §UI Notes agrees; Task 13 header-menu is stale — DIFF-1) |
| Task 14: copy-from-event deferred (ghost button) | Implemented | `create-event-page.tsx:80-83` |

## Implementation vs spec differences

- **DIFF-3 (*verified*, implementation likely wrong) — Per-item guestlist targeting UI missing.** Backend/validation/payload-builder/form-type all support `guestlistRowIds`/`guestlistIndices`, but the item-row UI exposes no control; `guestlistRowIds` is always `[]` on every add path (quick-add, duplicate, row editor), so created items are always all-guestlists. Task 10 AC requires guestlist targeting. **Per the owner directive this is a real must-fix gap** (not blocked by any dependency — the backend already supports it). `event-create-item-row.tsx`, `event-create-items-section.tsx:124`. → CQ-1.
- **DIFF-1 — Lifecycle in `EventDangerZoneSection`** (Settings → General), not the 0024 shell-header menu Task 13 described. *Spec body §UI Notes lines 210-214 mandate `EventDangerZoneSection`, so the spec supersedes Task 13.* Update Task 13. *(See 0025 DIFF-004 for the cross-spec placement debate.)*
- **DIFF-2 — `CreateEventSetupItemInput` adds `assignmentScope` + `quantityLimitMode`** (spec line 99 omits them). *Spec outdated* — matches the amended 0027 item model; tested. Update spec §API.
- **DIFF-4 — `activateEvent` retained for internal/historical drafts**; create returns ACTIVE, no activate UI. *Both acceptable.*

## Code quality findings

### Critical / High — none.

### Medium
- **CQ-1 (architecture, *verified*) — Item guestlist-targeting UI missing despite full backend support.** The create-event item row cannot scope an item to specific guestlists; `guestlistRowIds` is hard-set to `[]` and never editable. **Rec:** add a guestlist multi-select (analogous to `AppliesToControl` for dates) that writes `row.guestlistRowIds`; the payload builder (`create-event-payload.ts:62-65`) and backend already handle the rest. Medium refactor. *(Owner directive: spec/Task-10 requirement → must-fix.)*

### Low
- **CQ-2 (dead-code) — `CreateEventFormState.slug` is dead form state** (`create-event-page.tsx:39` `slug:''`; consumed by the payload builder but no UI control sets it). **Rec:** expose an optional advanced slug field, or drop `slug` from form state/payload (keep backend supplied-slug handling for API callers). Small change.
- **CQ-3 (duplication) — Resolver re-validates index ranges** that `createEventInputSchema` already rejects pre-tx (`setup-rows.ts:234-248`). **Rec:** keep as a defensive backstop with a comment, or drop. Small change.
- **CQ-4 (architecture) — Applies-to mode-switch logic lives inline in `AppliesToControl`, untested** (Task 10 expected an `item-row-helpers.ts` with tests for mode mutual-exclusion + indices clearing). `applies-to-control.tsx:40-49`. **Rec:** extract a pure helper + unit-test it. Small change.

## Test coverage findings

- **Existing (strong):** `create-event.test.ts` (full validation matrix); `resolvers.integration.test.ts` (atomic create with all child rows + ACTIVE + activity types; timezone; duplicate-guestlist rollback; permission FORBIDDEN + isolation NOT_FOUND; reserved/taken slug; missing show-day; duplicate/out-of-range index; all-guestlist zero-row writes; archive→restore; delete; updateEvent-archived; activateEvent no-dates rejection); dashboard `create-event-readiness`/`create-event-payload`/`event-lifecycle-actions`/`event-date-form` tests.
- **Missing:** **create-path date-overlap rejection + rollback** (overlap only tested for standalone date resolvers); item-row **applies-to mode/indices** unit test (Task 10 `item-row-helpers.ts` never created); resolver-level `endsAt==startsAt` rejection inside a multi-date payload; **plan-limit rejection** on createEvent; derived-slug collision exhaustion; exact `item_guestlists` subset writes.
- **Weak:** happy-path activity assertion uses `arrayContaining` (doesn't verify exact counts/order or absence of duplicates).
- **Recommended:** create-path overlap rollback; extracted item-row helper + test; plan-limit + exact-subset `item_guestlists` integration cases; tighten the activity assertion.

## Dead code and duplication

- Dead: `CreateEventFormState.slug` (CQ-2). Duplication: resolver index re-validation (CQ-3). Nested setup schemas exported but composed-only — acceptable public surface.

## Readability, comments, and JSDoc

- `applies-to-control.tsx:40` — the mutual-exclusion side effect (clearing selection flips to `NOT_DATE_SPECIFIC`) is implicit + untested (CQ-4).
- `setup-rows.ts:164-170` — the `quantityLimitMode` defaulting ternary is dense and duplicates a rule that ideally lives once.

## Security, permissions, and data consistency

All **Low / positive**:
- **SEC-1 (authorization):** `createEvent` gated by workspace-scoped `event.create`; isolation → NOT_FOUND (no leak); FORBIDDEN for missing key. Tested.
- **SEC-2 (transaction):** all writes + draft→active in one tx; rollback proven for the guestlist-conflict path.
- **SEC-3 (race-condition):** `lockWorkspaceMemberships` (plan-limit), `lockEventSchedule` (date overlap/insert), `lockEventGuestlists`, `lockEventItems` before respective inserts.
- **SEC-4 (workspace-isolation):** lifecycle mutations resolve event via `findById` then `requireEventPermission` on the event's own workspaceId; archived rejects updates.
- **SEC-5 (data-consistency):** activity metadata is benign (name/startsAt/endsAt/isShowDay); denylist-compliant.

## Recommended action plan

1. **Must fix (do now):** **DIFF-3 / CQ-1** — add the per-item guestlist-targeting control to the create-event item row (Task 10 requirement; backend already supports it; not blocked by any dependency).
2. **Should fix soon:** add createEvent **date-overlap rejection + full rollback** integration test; extract + unit-test the item-row applies-to mode/indices helper (Task 10); resolve **CQ-2** dead `slug` form state.
3. **Nice to have:** createEvent plan-limit / derived-slug-exhaustion / exact `item_guestlists`-subset tests; tighten the activity assertion to exact-set/order; optional frontend `event.create` route guard on `events/new`.
4. **Spec/documentation updates:** DIFF-1 (update Task 13 to the shipped danger-zone placement), DIFF-2 (`CreateEventSetupItemInput` adds `assignmentScope`/`quantityLimitMode`), note the overlap helper is the shared `event-date-form.ts`; **promote spec 0028 from `in progress`** once CQ-1 + the overlap test land.

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **DIFF-3 / CQ-1:** Per-item guestlist targeting — the backend + Task 10 call for it but the create UI omits it. (Owner directive says do it; flagging only to confirm there's no intentional "all-guestlists at create, refine later in item settings" product choice that would relocate this rather than add it to create.)
2. **CQ-2:** Should the create page expose an optional slug-override field, or is auto-derived-only the intended UX (making `CreateEventFormState.slug` dead code to remove)?
