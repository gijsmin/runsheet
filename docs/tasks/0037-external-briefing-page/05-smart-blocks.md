# 05. Smart blocks — Attendee details and Assigned items

## Objective

Define the server-resolved, **read-only** models and the design-accurate rendering contracts for the
two smart blocks the briefing design features — **Attendee details** (a new `attendee_details` block
kind, description-list layout) and **Assigned items** (the existing `assigned_items` block, date-grouped)
— and wire **Attendee details** into the dashboard template-editor insert menu.

## Source files & docs

- Design (cite all three; open the HTML in a browser):
  [`briefing.html`](../../designs/external/briefing/briefing.html),
  [`briefing.png`](../../designs/external/briefing/briefing.png),
  [`briefing.mobile.png`](../../designs/external/briefing/briefing.mobile.png).
- [`packages/validation/src/templates/block-configs.ts`](../../../packages/validation/src/templates/block-configs.ts)
  — `dynamicBlockKinds`, `assignedItemsConfigSchema` (`groupBy: none|category|date`,
  `showStatus: boolean`), `attendeeTableConfigSchema` (the multi-attendee table — **not** this block).
- `packages/validation/src/templates/block-registry.ts`, `template-type-sets.ts` — register the new
  block for `briefing_page` (+ attendee email if appropriate) and gate it to those types.
- Render pipeline from task 04: `apps/api/src/modules/briefing/render/`.
- Dashboard editor insert menu: `apps/dashboard/src/modules/templates/editor/` (insert/smart-blocks
  menu).
- Attendee + custom-field data: `docs/domains/attendees.md` (fields, custom field values, assigned
  items: quantity = one row per unit, notes, dates via `attendee_dates`).
- Decision recorded in [01-spec-alignment-and-open-decisions.md](01-spec-alignment-and-open-decisions.md).

## Scope

### Attendee details block (decision H — new `attendee_details` kind preferred)

- **Validation (option A, preferred):** add `attendee_details` to `dynamicBlockKinds` and a typed
  `attendeeDetailsConfigSchema` (`.strict()`, no `z.any()`); register it for `briefing_page` in
  `block-registry.ts` / `template-type-sets.ts`. **Fallback (option B):** extend
  `attendeeTableConfigSchema` with `renderMode: "single_attendee_details"` only if (A)'s blast radius is
  too large (per task 01).
- **Config shape (v1, keep minimal):** a **small fixed/default field set** is acceptable for v1
  (standard attendee fields that resolve + selected custom-field values). Add a minimal field-selection
  config (e.g. an ordered list of `{ source: 'attendee'|'attendee.customField'|'guestlist', key }`)
  **only if** it's feasible to also expose it in the editor without unsupported config UI. Do **not**
  build a generic multi-column or generic description-list block.
- **Resolved model (read-only):** for the **personalized** attendee, an ordered list of
  `{ label, value }` rows drawn from standard attendee fields, the guestlist (the "Partner" row in the
  design maps to the attendee's guestlist label, e.g. "Awakenings - Guestlist 5"), and custom-field
  values. Resolve server-side from the task-04 `BriefingData` bag.

### Assigned items block (existing `assigned_items`)

- Use the existing block with `groupBy: "date"` and **status off** (the design shows no status).
- **Resolved model:** items grouped by date; the date-less group label is **"All event days"**;
  each row is `{ quantity, name, note? }`. Because assignment is one row per unit, **aggregate** equal
  (item, date, note) rows into a quantity (e.g. `2 × Drink tokens`).

### Editor insert menu (dashboard)

- Add **"Attendee details"** to the smart-blocks insert menu for `briefing_page` templates; keep
  **"Assigned items"** as the existing smart block.
- Do **not** expose unsupported configuration UI: if v1 uses a fixed/default field set, the insert
  action inserts the block with default config and no field editor.

## Out of scope

- The outer page chrome, banner, callouts, buttons, file blocks (task 07).
- Order/partner blocks (`order_summary`, `order_items_table`, etc.).
- Status pills, avatars, controls, editing — none of these render.
- `credential_summary` visual treatment — it must still expand read-only (task 04) but is not featured
  in this design; render it minimally.

## Implementation notes — exact visual constraints (from the design)

**Both blocks:** no outer card, no background tint, no avatar, no pills, no status indicators, no
controls. **Normal text color only** — the renderer has **no muted-text support yet**, so create
hierarchy through **font size, font weight, spacing, and border color**, not muted color. **Do not add
a new muted color setting just for this.**

**Attendee details (description list):**
- Use semantic `<dl>` / `<dt>` / `<dd>`.
- **Desktop:** label and value on the **same row**. **Mobile:** label **stacked above** value
  (single column, per `briefing.mobile.png`).
- **Subtle row separators** between rows, using the template `style_configuration` **`borderColor`** if
  present, else a neutral default border color.
- **Missing fields are omitted** (no empty rows). **Long values wrap.**
- Example rows (from the design): Attendee · Partner · Email · Company · Role · Arrival date · Dietary
  preference · T-shirt size.

**Assigned items (grouped list):**
- Date group headings (e.g. "Saturday 16 May", "Sunday 17 May"), date-less group = **"All event days"**.
- **Quantity has fixed-width alignment** so item names line up (e.g. a fixed-width `N ×` column).
- **Group separators only** — separators between date groups, **not** between every item.
- **Notes** render **below** the item name in **smaller normal text** when present.

**Empty-state rules (define the behavior, not just a test):**
- **Attendee details:** if **no configured fields resolve**, **omit the block entirely** (render
  nothing).
- **Assigned items:** if **no visible assigned items** exist, **omit the block by default**. Do **not**
  render a "No assigned items" message unless an explicit "show empty" config is added in a later spec.

## Acceptance criteria

- [ ] `attendee_details` exists as a dedicated, strictly-typed block (option A) — or `attendee_table`
      gains `renderMode: "single_attendee_details"` (option B per task 01) — registered for
      `briefing_page`; **no generic description-list block**.
- [ ] Attendee details resolves the personalized attendee's standard fields + custom-field values +
      guestlist ("Partner"), renders as `<dl>`/`<dt>`/`<dd>`, desktop label+value same row / mobile
      stacked, subtle separators from `borderColor`, **missing omitted**, long values wrap, **normal
      text color only**.
- [ ] Assigned items renders date-grouped (date-less = "All event days"), fixed-width quantity
      alignment, **group separators only**, notes below the name in smaller normal text, read-only.
- [ ] Quantities aggregate one-row-per-unit assignments into `N × Item`.
- [ ] Empty Attendee details → block omitted; empty Assigned items → block omitted (no "No items"
      message).
- [ ] The dashboard editor insert menu offers **"Attendee details"** (briefing templates) and keeps
      **"Assigned items"**; no unsupported config UI is exposed.

## Tests

- **Unit (`*.test.ts`):** attendee-details model — missing values omitted, long values preserved,
  custom fields included, guestlist→Partner mapping, empty → block omitted. Assigned-items model —
  date grouping + "All event days" bucket, quantity aggregation + fixed-width data, notes present/
  absent, date-specific vs date-less, empty → block omitted.
- **Validation tests:** the new block schema is `.strict()` / typed; it's allowed on `briefing_page`
  and rejected on disallowed types; default config round-trips through `validateTemplateContent`.
- **Frontend logic-only (`*.test.ts`):** typed-node → row mapping for both blocks (no JSX render tests
  here; visuals are verified in task 07 / story or manual QA).

## Dependencies & order

- **Depends on:** 04 (render pipeline + `BriefingData`). **Blocks:** 07 (visual implementation), 08
  (preview shows the same blocks). Coordinate the validation change with the 0031 editor owner.
