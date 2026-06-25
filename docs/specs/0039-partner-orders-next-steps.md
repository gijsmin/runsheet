# 0039 — Partner Orders: Next Steps (Roadmap & Alignment)

## Status
draft — **roadmap/alignment spec, not implementation.** Plans no order behavior, schema, or migration.

## Context
Partner orders are specified in `0032` (internal order model) and `0033` (external portal), both draft/unimplemented. Decision: make **briefing runtime (`0037`) + assignment (`0038`)** the next implementation and **defer partner orders**. This spec records sequencing, the dependencies orders will inherit, and the cross-references to add to `0032`/`0033` — without overpromising what `0038` provides.

## Goals
- State the roadmap: `0037` → `0038A` → validate segments → `0038B/0038C` → order runtime.
- Define how orders will **consume** the assignment model + 0037 render spine once they resume.
- List the precise cross-reference notes to add to `0032`/`0033` (after approval).

## Non-Goals / Out of Scope
- Any partner-order implementation/schema/migration/task plan.
- Promoting `0032`/`0033` above briefing runtime.
- Deciding the order-template-selector shape (flagged for order specs).
- Order/email rendering design.

## Domain / Spec Docs Consulted
`docs/domains/orders.md`, `docs/domains/partners.md`, `docs/domains/templates.md`, `docs/domains/activity.md`; `docs/specs/0032-partner-orders-and-internal-review.md`, `docs/specs/0033-external-order-portal.md`, `docs/specs/0037-external-briefing-page.md`, `docs/specs/0038-template-assignment-and-guestlist-segment-matching.md`.

## Decisions Applied
- **Defer; sequence after `0037`/`0038`.**
- **Reuse, don't fork:** `order_page` rendering reuses the 0037 render spine bounded by `order_page` allowlists; assignment reuses `template_assignments`.
- **No premature/overpromised genericity.** **`template_assignments` v1 targets event/guestlist/guestlist-segment only — it does NOT support per-order or per-partner assignment.** Order specs will choose one of: (1) **extend** `template_assignments` with order/partner target columns; (2) introduce a **separate** order-template selection model; (3) keep **direct** `orders.{portal_template_id,email_template_id}` selectors. `0039` does not pick.

## Sequencing & Dependencies
1. `0037` proves the render spine. 2. `0038` provides assignment + precedence (and, gated, segments). 3. **Then** order runtime: `order_page` render (reuse 0037), `order_email` send (separate email render), portal submission (`0033`), review (`0032`). Orders depend on `0038`, `0037`, `0031`, `0030`, `0026`/`0029`.

## How Partner Orders Will Consume the Model (future)
- **`order_page` rendering:** 0037-style resolution with `order_page` allowlists, bounded to the order's token scope `{orderId,eventId,workspaceId}` (no attendee/internal data) per `0033`.
- **`order_email` rendering:** future email pipeline (MIME-safe HTML + text), not designed here.
- **Template selection:** per the three options above — assignment-table extension vs separate model vs direct selectors; type-compatibility + same-event + `restrict` always apply.
- **Activity/actor:** order/portal activity uses the reserved `partner_contact` actor work from `0033` (distinct from briefing's `system` actor).

## Cross-References to Add to 0032 / 0033 (apply only after approval)
- `0032`: "Order-template selection and any future order-page rendering depend on the `0038` assignment model; **`0038` does not yet provide per-order assignment** — the selector shape (extend `template_assignments` vs separate model vs direct fields) is decided in the order specs. Order runtime follows briefing runtime (`0037`); partner orders are not prioritized above it."
- `0033`: "Order-portal rendering reuses the `0037` render spine bounded by `order_page` allowlists; surface/transport stays symmetric with `0037`."
- No other edits.

## Open Questions / Risks
- **OQ-J** Order template selector shape (extend table vs separate model vs direct selectors).
- Email rendering pipeline (future); per-contact attribution / `partner_contact` actor (from `0033`); resume timing (after `0037`/`0038` ship or are validated).

## Implementation Phases (future, high-level — not planned here)
F1 order-template selection decision · F2 `order_page` rendering (reuse 0037) · F3 `order_email` render + send · F4 portal submission (`0033`) + review (`0032`). No task directory until promoted.
