# 04. Portal view model and template rendering

## Objective

Build the narrow, allowlisted portal view model (with an asserted denylist) and the server-side order
render pipeline: resolve the order's selected `order_page` template to typed display nodes plus the
six functional-block placeholders, with the fail-safe system-default fallback for sent orders whose
template becomes unusable.

## Source files & docs

- Spec §Portal View Model (allowlist + denylist — authoritative), §Rendering, D3, D4.
- [`apps/api/src/modules/briefing/render/`](../../../apps/api/src/modules/briefing/render/) — the
  render spine this pipeline mirrors as an order sibling (load → validate → resolve → mint media →
  emit typed nodes).
- 0032 task 07 — the `order_page` block contract, placeholder/config types, and the
  `order.*`/`partner.*` variable scopes this pipeline consumes.
- `@runsheet/template-renderer/react` — shared typed-node renderer (client side consumes in 08).
- 0032 tasks 02/06 — order/allocation read shapes and counters.

## Scope

1. **View model DTOs** — allowlisted, order-scoped, never the internal `Order`/`Attendee` GraphQL
   types. Exactly (spec §Portal View Model): order identity (display code `ORD-N`, status, the
   timestamps state banners need); partner name; selected order-contact **names** (no emails beyond
   recipient names); event name + event dates (id, name, date); deadline; organizer `instructions`;
   allowed guestlists (id, name, code prefix) with their **portal-editable** custom-field definitions
   only (label, type, required, options); the order's own attendee rows (name, email, guestlist,
   dates, display id, status, current `review_note`, per-row item summary); item allocations with
   scope + counters (`limit`, requested/pending, approved, remaining) and the order's own
   item-request rows (both scopes, status, current note); `max_attendees` + used count;
   `changes_requested_message`; editability flags (02).
2. **Denylist, asserted in tests:** other orders; internal activity; remarks/internal notes;
   workspace users/members; billing data; unrelated event or workspace data; the access key or any
   secret; internal-only custom fields; hidden preserved field values.
3. **Order render pipeline** (order sibling of the briefing render dir): load the selected template →
   re-validate content for `order_page` → resolve variables from the order-context bag (order,
   partner name, event basics — **never attendee PII into template text**) → resolve `template_media`
   file ids to public-safe URLs → emit typed display nodes + functional-block placeholders (typed
   placeholder + config, per 0032/07's contract). No raw HTML anywhere.
4. **Fallback (D4):** if a **sent** order's selected template is unusable (archived, deleted,
   invalid, wrong type), render a system-default layout — all six functional blocks, minimal chrome —
   flag `templateFallback: true` in the resolve response, and emit a server `warn` with non-secret
   ids. Missing blocks are never quietly injected into a broken custom layout; fallback never applies
   pre-send (0032 gates send on a valid template, so an unsent order has no portal to render).

## Out of scope

- The authoring contract, required-block validation, editor, variables catalog (0032 task 07 — owns).
- Client-side hydration of placeholders into interactive components (08).
- Live-data endpoints (05/06/07) — live rows/counters always come from the view model, never baked
  into template content.
- The dashboard-side unusable-template warning (0032 task 09 — computed internally there; this task
  only ships the flag + warn log).

## Implementation notes

- Build the view model through dedicated mappers with explicit field lists — additions must be
  deliberate (allowlist style), so a new internal column never leaks by default.
- Counters come from 0032/06's counting helpers (pending + approved; declined/revoked/deleted free
  capacity) — do not re-derive the rule here.
- Contact emails: partners already know who was invited; the model carries recipient **names** only.
- Template re-validation on every resolve keeps an edited-into-invalid template from rendering
  half-broken — it flips to fallback instead.

## Acceptance criteria

- [ ] The view model contains exactly the allowlisted fields; a snapshot/shape test fails on any
      addition outside the list.
- [ ] Denylist test sweeps the serialized resolve payload for every listed exclusion (incl. the key
      and internal-only fields) across representative fixtures.
- [ ] Display nodes resolve variables/media within the order allowlists; functional placeholders
      arrive typed with config for all six blocks in template order.
- [ ] Unusable-template-after-send matrix (archived / deleted / invalid / wrong type) → fallback
      layout + `templateFallback: true` + warn log with ids only.
- [ ] No raw HTML in any resolved model; media URLs are public-safe (no storage keys).

## Tests

- **Integration:** allowlist/denylist assertions; rendering with a real template (display + all six
  placeholders); each fallback trigger; variable resolution scope (no attendee PII in template text);
  cross-order isolation of every embedded collection.
- **Unit:** mapper field lists; fallback classification; counter embedding.

## Dependencies & order

- **Depends on:** 02 (scope/classification); 0032 tasks 02 (read shapes) and 07 (block contract).
  **Blocks:** 08 (renders this model); 09/10 assert against it.

## Safety checks

- Allowlist-by-construction: mappers enumerate fields; nothing spreads a repo row into a response.
- The denylist test is a permanent regression net, not a one-off audit.
- Fallback is fail-safe rendering, not fail-open data: it changes layout, never widens the view
  model.
