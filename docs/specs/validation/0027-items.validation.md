# Validation: 0027 - Items

Source spec: `./docs/specs/0027-items.md` (declared status: approved; definition-only slice)
Task dir: `./docs/tasks/0027-items/` (01–10)

## Status

- Implementation status: **Complete**
- Confidence: **High**
- Risk level: **Low**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `items.integration.test.ts`; `packages/database` integration PASS incl. `items.repo.integration.test.ts`; validation item tests.

The definition-only items slice is solid and well-tested: item CRUD + reorder (advisory lock + max+1), nullable `quantityLimit` + `quantityLimitMode`, `assignmentScope`, guestlist targeting via `item_guestlists`, the event-date/guestlist removal constraints, and layered validation (Zod + resolver same-event/workspace + DB constraints). Authorization, isolation, transactions, and activity redaction are all correct. Findings are Low (minor duplication), and several spec sections are simply **stale** because later slices (per-date limits + the full Details/Rules UI) already landed on top.

## Scope reviewed

`packages/database/src/schema/{items,item-dates,item-guestlists,item-date-limits}.ts` + `repositories/items.repo (+ items/{write,ordering})` + `item-guestlists.repo`; `apps/api/schema/item.schema.graphql`; `apps/api/src/modules/items/**` (queries/mutations/mapper/fields/helpers/{access,references,reorder,update-metadata}); `packages/validation/src/items/{schemas,primitives,validation}.ts`; `core/permissions`/`activity`; dashboard `modules/items/**` (incl. availability/visibility/assignment/limits sections + per-date-limits table); tests above.

## Spec/task implementation matrix

25 Implemented, 1 Different (SDL nullability), 1 Partial (guestlist-removal preflight). Highlights:

| Item | Status | Evidence |
|---|---|---|
| Items table + item-dates/guestlists/date-limits + repos | Implemented | `schema/items.ts`; `items.repo` |
| SDL Item type + enums + Create/Update/Reorder/Filter inputs | Implemented | `item.schema.graphql:33-101` |
| Item CRUD + reorder (advisory lock + max+1) | Implemented | `create/update/archive/restore/reorder-item.ts` |
| Nullable `quantityLimit`; `quantityLimitMode`; `assignmentScope` | Implemented | mapper coerces null → non-null GraphQL fields (DIFF-1) |
| Guestlist targeting via `item_guestlists` (same-event) | Implemented | `helpers/references.ts` |
| Event-date removal blocked by any `item_dates` row | Implemented | `remove-event-date.ts` + repo constraint |
| Guestlist removal blocked by any `item_guestlists` row | **Partial** | `listReferencesForGuestlistIds` exists but no resolver consumes it (no guestlist hard-delete exists) — CQ-1 |
| `quantity_limit > 0` check; no plan gate in 0027 | Implemented | DB check; availability metadata only |
| Per-date numeric limits | Different | full `item_date_limits` table + UI shipped ahead of the 0027 Non-Goal (DIFF-2) |
| Item CRUD/reorder permission keys | Implemented | `item.*` keys; per-key integration tests |

## Implementation vs spec differences

All **non-defects**:
- **DIFF-1 — `assignmentScope`/`quantityLimitMode` are non-null in SDL** (DB nullable; mapper defaults). *Spec outdated on the nullability detail* — non-null + deterministic mapper is a cleaner client contract.
- **DIFF-2 — Per-date numeric limits fully implemented** (table, repo, SDL `ItemDateLimit`/`PerDateLimitInput`/`Item.dateLimits`, validation, resolver wiring) despite 0027's explicit Non-Goal. *Spec outdated* — later-slice work layered on the 0027 foundation; breaks no 0027 AC.
- **DIFF-3 — Dashboard exposes date selection/guestlist targeting/assignment-scope/limits editing + full Rules tab** (spec UI Notes said these were "not yet exposed"). *Spec UI Notes stale.*
- **DIFF-4 — `reorderItems` re-validates at both resolver and repo** (repo guard uses a plain Error → would be 500 if reached directly, but the resolver always validates first). *Both acceptable* — see CQ-2.

## Code quality findings

### Critical / High / Medium — none.

### Low
- **CQ-1 (architecture) — Guestlist-removal preflight helper has no resolver caller.** `itemGuestlists.listReferencesForGuestlistIds` is invoked only by repo integration tests; no guestlist hard-delete/remove mutation exists (only archive). **Rec:** leave in place (contract for the future path); when a guestlist remove resolver lands, route it through this for a friendly INVALID_INPUT. No action for 0027.
- **CQ-2 (duplication) — Reorder exact-set validation duplicated** between `helpers/reorder.ts` (`assertExactItemReorderSet`, INVALID_INPUT) and `items/ordering.ts` (`assertExactReorderSet`, plain Error). **Rec:** keep the resolver helper canonical; trim the repo guard to an invariant assertion or document it as protection for direct repo callers (0028 setup). Small change.
- **CQ-3 (duplication) — `quantityLimitMode`/`assignmentScope` defaulting duplicated** between repo `create()` and the resolver (resolver always supplies both, so the repo derivation is a dead branch on the GraphQL path). **Rec:** centralize in one shared helper. Small change.
- **CQ-4 (error-handling) — `Item.dates`/`targetGuestlists` field resolvers throw INTERNAL_SERVER_ERROR on workspace/event mismatch** (`fields.ts:38-77`). **Rec:** none — this is the desired strict integrity behavior.

## Test coverage findings

- **Existing (strong):** `items.integration.test.ts` (CRUD, reorder, references, per-key permissions, workspace-mismatch); `items.repo.integration.test.ts` (incl. guestlist-removal reference checks); validation tests (eventDateIndices rejected via `z.never`, dup detection, quantity ≥1, color/icon, applies-to refinement).
- **Missing:** resolver-level per-event name collision → CONFLICT (covered at repo/DB level, not end-to-end); "same-workspace wrong-event" guestlist reference rejection as a distinct case; GraphQL-surface assertion that archiving a guestlist preserves item targeting (covered only at repo level).
- **Weak:** ownership-chain negatives partially covered (workspace mismatch tested; foreign-event `item(id)` lookup by an unauthorized actor not separately asserted).
- **Recommended:** the three resolver-level cases above.

## Dead code and duplication

- **Unused:** `itemGuestlists.listReferencesForGuestlistIds` (no production caller — CQ-1).
- **Duplication:** reorder validation ×2 (CQ-2); `quantityLimitMode`/`assignmentScope` defaulting ×2 (CQ-3).

## Readability, comments, and JSDoc

- `items/ordering.ts:112-129` — add JSDoc noting `assertExactReorderSet` is a defensive backstop for direct repo callers (CQ-2).

## Security, permissions, and data consistency

All **Low / positive**:
- **SEC-1 (authorization):** every item mutation/read enforces event-scoped `requireEventPermission` with the exact key after resolving the event + ownership chain. Per-key integration tests.
- **SEC-2 (workspace-isolation):** references (eventDateIds/guestlistIds/perDateLimits) validated against the parent event's id AND workspaceId; denormalized mismatches → integrity error.
- **SEC-3 (transaction):** multi-row writes wrapped in `ctx.db.transaction`; create/restore/reorder acquire `lockEventItems` before sort-order reads; advisory lock + max+1 prevents duplicate positions.
- **SEC-4 (data-consistency):** activity never stores raw free-text (name/description `{changed:true}`; bounded scalars `{from,to}`; date/guestlist diffs as id lists); denylist runs.
- **SEC-5 (validation):** layered Zod + resolver + DB constraints.

## Recommended action plan

1. **Must fix before production:** none.
2. **Should fix soon:** none.
3. **Nice to have:** CQ-2/CQ-3 (dedupe reorder validation + defaulting); add the three resolver-level integration cases (name-collision CONFLICT, wrong-event guestlist ref, archive-preserves-targeting).
4. **Spec/documentation updates:** DIFF-1 (SDL non-null), DIFF-2 (per-date limits now implemented — Non-Goal stale), DIFF-3 (UI Notes stale — availability/visibility/assignment/limits editing shipped); reconcile Task-02 doc (lists 3 enums; code has 5 + 6 categories incl. `equipment`); flip the Task-09 final-gate checkboxes now that test health is green.

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **DIFF-2:** Should `item_date_limits` (per-date limits) stay in the items module, or be relocated/cross-referenced under the owning assignment slice? It's complete + tested but contradicts 0027's Non-Goal.
2. Will a guestlist hard-delete/admin-cleanup resolver be added later (to exercise `listReferencesForGuestlistIds`), or is the DB no-action FK the permanent guard?
3. Task-02 doc lists only 3 enums + omits `equipment` — doc drift to fix (code/spec both have all 5 enums + 6 categories)?
