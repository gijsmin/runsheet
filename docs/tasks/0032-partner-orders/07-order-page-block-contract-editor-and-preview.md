# 07. order_page block contract, editor, and preview

## Objective

Fill in the `order_page` authoring contract on the shipped template system: six required functional
block kinds, required/default block sets, `order.*`/`partner.*` template variables, selection
validation (at select and re-validated at send), non-removable editor cards, and the internal
preview-as-order. Rendering of this contract in the portal is 0033's task 04; this task owns
everything authoring-side.

## Source files & docs

- Spec §Template Model (block table — authoritative), D3, §Sequencing (direct selector; no
  `template_assignments` extension; order-email rendering is follow-up).
- [`packages/validation/src/templates/template-definitions.ts`](../../../packages/validation/src/templates/template-definitions.ts) — `order_page` already defined (L79) with an empty required-blocks entry and placeholder defaults; this task fills them in.
- `packages/validation/src/templates/block-registry.ts` / `block-configs.ts` /
  [`required-blocks.ts`] / [`default-blocks.ts`] /
  [`variable-catalog.ts`](../../../packages/validation/src/templates/variable-catalog.ts) — the
  shared catalogs (same blast radius the 0037 `attendee_details` block had: registry + configs +
  type sets + editor insert menu + tests consume the same allow-lists).
- [`docs/domains/template-blocks.md`](../../domains/template-blocks.md) — block categories +
  `BlockCapabilities`; [`docs/ai/CONVENTIONS.md`](../../ai/CONVENTIONS.md) §Template Conventions.
- Dashboard template editor (0031) for the block cards; the preview path for preview-as-order.

## Scope

1. **Six new block kinds** (category **system**, per the spec table): `order_header` (display),
   `order_attendee_entry` (**interactive**), `order_attendee_overview` (display),
   `order_item_requests` (**interactive**, both scopes: "Per-person items" and "Company / event
   services & logistics"), `order_submit` (**interactive**), `order_change_requests` (display).
   Registered in `block-registry.ts`/`block-configs.ts` with strict typed configs (no `z.any()`),
   capabilities: non-removable, non-duplicateable; presentation/title editability per
   `template-blocks.md` category rules. Optional content remains the standard editable section blocks.
2. **Required + default blocks:** `required-blocks.ts` for `order_page` = the six system blocks;
   `default-blocks.ts` seeds a new `order_page` template with all six plus one editable section.
   Saving a template that removes a required block is rejected server-side by the existing
   required-block validation mechanism — a template can never remove the partner's ability to submit.
3. **Variables:** add `order.*` and `partner.*` scopes to `variable-catalog.ts` for the order types
   (e.g. `order.displayCode`, `order.deadline`, `partner.name`; `event.*` already exists). Verified
   absent today. Section-visibility rules stay unavailable for `order_page` in MVP (the condition
   catalog has no order sources — unchanged).
4. **Interactive blocks are contracts, not markup:** the resolved model carries them as typed
   placeholders + configuration; `apps/external` hydrates them (0033 task 08). Display blocks render
   through `@runsheet/template-renderer/react` like briefing blocks. This task defines the
   placeholder/config types both sides share.
5. **Selection validation:** `orders.portal_template_id` nullable while `draft`; an
   `assertSelectableOrderTemplate` helper — same event, type `order_page`, `active`, required blocks
   present — applied at selection (05's update) and **re-validated at send**. There is no
   system-seeded default template in MVP: send without a valid selection is blocked; the 0033
   fallback layout exists only for already-sent orders whose template later becomes unusable, never
   as a way to send template-less orders.
6. **Editor:** the six block cards in the dashboard block editor for `order_page` (non-removable),
   insert menu limited appropriately; optional sections behave as in other page types.
7. **Internal preview-as-order:** the dashboard template preview path gains an order-context mode —
   pick an order; render through the same resolution 0033 uses, minus interactivity (placeholders
   render as labeled static stand-ins). Permission: `order.view` to pick/preview an order,
   `event.templates.manage` for editing.

## Out of scope

- Portal-side rendering, hydration, live data, and the fallback layout (0033 task 04/08).
- `order_email` template rendering (named follow-up spec; MVP order emails are 08's fixed
  transactional templates).
- Extending `template_assignments` — order selection is the direct FK by decision (former OQ-J);
  no event-default `order_page` slot in MVP.
- New condition/visibility sources for order pages.

## Implementation notes

- Data each block may receive comes from the 0033 portal view model (spec block table lists it
  per block); template content never embeds live data — placeholders + config only.
- `order_header` renders organizer `instructions`; `order_change_requests` renders the current
  `changes_requested_message` + anchors to rows needing fixes — both are display blocks fed by the
  view model, not stored template content.
- Shared-validation blast radius (0037 lesson): registry, configs, type sets, editor insert menu, and
  their tests move together — coordinate as one change.

## Acceptance criteria

- [ ] All six kinds registered with strict configs; `order_page` required-blocks = exactly these six;
      default-blocks seed = six + one editable section.
- [ ] Server-side save/selection/send validation rejects any `order_page` template missing a required
      block (existing mechanism, new type wired).
- [ ] `assertSelectableOrderTemplate` rejects cross-event, archived, wrong-type, and
      missing-required-block templates at selection and again at send.
- [ ] `order.*`/`partner.*` variables resolve in editor autocomplete and are scoped to order types
      only.
- [ ] Editor shows the six cards as non-removable; preview-as-order renders a chosen order's context
      through the shared resolution with static placeholder stand-ins.
- [ ] No dormant selector surfaces anywhere (the only selection path is the order's direct FK).

## Tests

- **Unit:** required-block validation matrix for `order_page` (remove each block → reject); block
  config schemas; variable-catalog scoping (order variables absent from briefing types).
- **Integration:** selection/send validator matrix; default-blocks seed passes validation;
  preview-as-order resolves an order's context under `order.view` and is denied without it.
- **Frontend logic-only:** editor insert-menu/type-set filtering for `order_page`.

## Dependencies & order

- **Depends on:** 02 (`orders.portal_template_id`), 05 (send wiring + preview query mount point;
  parallelizable with the stub pattern). **Blocks:** 09 (editor/preview UI polish), 0033 task 04.

## Safety checks

- Required system blocks and locked behavior validated **server-side**; editor affordances are
  convenience only.
- No attendee PII in template variable resolution (variables are order/partner/event basics; live
  rows come from the portal view model at render time — 0033).
- Never hand-edit generated artifacts; catalogs stay strictly typed.
