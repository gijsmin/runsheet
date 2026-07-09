# 03. Assigned-items and attendee order extensions

## Objective

Extend the shipped `assigned_items` machinery so one table carries **attendee-scoped and order-scoped
item request rows** (same catalog, two request scopes — spec D1), and attach attendees to orders:
`assigned_items` gains `order_id`, a nullable `attendee_id`, an explicit `scope` discriminator with a
CHECK constraint, and `review_note`; `attendees` gains `order_id` and `review_note`. Precise
discriminator, not a nullable-column hack.

## Source files & docs

- Spec §Data Model Changes — "Proposed extension of `assigned_items`" (the three-row-shape table is
  authoritative) and the `attendees` modification paragraph; §Decisions D1 (two scopes, rejected
  person-attachment workaround), D6 (row notes).
- [`packages/database/src/schema/assigned-items.ts`](../../../packages/database/src/schema/assigned-items.ts)
  — the schema comment already reserves `order_id` for this spec.
- [`packages/database/src/schema/attendees.ts`](../../../packages/database/src/schema/attendees.ts) —
  `source` already includes `order_portal` ([`enums/attendees.ts`](../../../packages/database/src/enums/attendees.ts)).
- [`packages/database/src/repositories/assigned-items.repo.ts`](../../../packages/database/src/repositories/assigned-items.repo.ts) — extended for scoped rows.

## Scope

1. **`assigned_items`**: add `order_id` uuid null fk → orders (`restrict`); make `attendee_id`
   nullable; add `scope` `item_request_scope` not null **default `'attendee'`** (the default backfills
   every existing row — no data rewrite); add `review_note` text null (current reviewer note, D6).
2. **CHECK constraint** for exactly three row shapes:
   `(scope = 'attendee' AND attendee_id IS NOT NULL) OR (scope = 'order' AND attendee_id IS NULL AND order_id IS NOT NULL)`
   | Case | `scope` | `attendee_id` | `order_id` |
   |---|---|---|---|
   | Internal/non-order attendee item (today's rows) | `attendee` | set | null |
   | Partner-order attendee item | `attendee` | set | set |
   | Partner-order order-level item | `order` | **null** | set |
3. **`attendees`**: add `order_id` uuid null fk → orders (`restrict`) and `review_note` text null.
   Internally created attendees keep `order_id` null; portal-created ones set it plus
   `source = 'order_portal'` (0033 writes them).
4. **Same-workspace/event integrity rule:** every write attaching `order_id` (either table) validates
   the row belongs to the same `workspace_id`/`event_id` as the order — the FK alone cannot enforce
   that. Repo-level guard shared by internal (06) and portal (0033) write paths.
5. **Repository extensions** (`assigned-items.repo.ts`): create/read/count order-scoped rows; filter
   by `(order_id, scope)`; per-cell `(item_id, event_date_id?, scope)` counting shapes consumed by 06.
6. Migration via `pnpm db:generate` — additive; existing rows land as `scope='attendee'` via default.

## Out of scope

- Status-transition/review behavior changes (task 06 — reuses the shipped transition helpers).
- Any portal write path (0033 tasks 05/06).
- Renaming or splitting `assigned_items` — the spec states the naming debt plainly and defers a
  rename/split until order-level fulfillment is designed.

## Implementation notes

- **Attendee-keyed-surface exclusion rule (spec-level, explicit):** every attendee-keyed surface
  (attendee detail matrix, check-in, briefing item lists, per-attendee counts) must exclude
  `scope='order'` rows. They already filter by `attendee_id`, which order rows never match — but add
  the explicit `scope` filter where queries are assembled so no future surface joins them
  accidentally, and assert it in tests (10).
- **Issue actions on `scope='order'` rows are rejected** — fulfillment for order-scoped rows is
  future (0035 seams); MVP treats them as review-only rows. Enforcement lands with the status
  helpers in 06; the repo shapes here must carry `scope` so 06 can gate on it.
- Order-level needs are **never** modeled by attaching an order-scoped item to some person's row —
  that workaround is rejected by D1 (check-in would try to issue company logistics to a person; the
  request would die with the attendee row).

## Acceptance criteria

- [ ] `assigned_items` has `order_id`, nullable `attendee_id`, `scope` (default `'attendee'`),
      `review_note`; the CHECK admits exactly the three row shapes above and rejects everything else.
- [ ] Existing rows read back unchanged as `scope='attendee'`, `order_id` null after migration.
- [ ] `attendees` has `order_id` + `review_note`; both FKs `restrict`.
- [ ] The same-workspace/event guard rejects attaching a row to an order from another event or
      workspace (both tables).
- [ ] Repo helpers expose scoped reads/counts; attendee-keyed read shapes filter `scope='attendee'`.
- [ ] `pnpm db:generate` additive; `pnpm db:check` clean.

## Tests

- **Integration:** CHECK-constraint matrix — all three valid shapes insert; `scope='order'` with an
  attendee, `scope='order'` without an order, `scope='attendee'` without an attendee all reject.
  Cross-event/cross-workspace `order_id` attachment rejected by the guard. Attendee-keyed queries
  never return `scope='order'` rows. Backfill: pre-existing rows unaffected.
- **Unit:** repo filter shapes (`(order_id, scope)` and per-cell counting keys).

## Dependencies & order

- **Depends on:** 02 (`orders` table for the FKs). **Blocks:** 04, 05, 06 (and 0033 tasks 05/06).

## Safety checks

- Additive migration; default-value backfill only; never hand-edit `migrations/**`.
- Workspace isolation on every new read/write path; the integrity guard is server-side, not
  client-trusted.
- `review_note` content is partner-visible by design (D6) but must never appear in activity metadata
  as free text (08 records `{ review_note: { changed: true } }`).
