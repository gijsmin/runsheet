# 01. Spec audit and sequencing (approval gate)

## Objective

Ratify spec 0032 so implementation can start: confirm the spec's decisions and verified-state claims
against the repo as it stands **at execution time**, close the spec's open questions with the defaults
recorded below, add the Approval Record, and record the domain-doc amendment targets. **This task is
the gate: tasks 02–10 are blocked until it is complete, and implementation must not start while the
spec remains draft.** This task is executed by a future session with owner sign-off — the task-set
creation pass deliberately did not promote the spec.

## Source files & docs

- [`docs/specs/0032-partner-orders-and-internal-review.md`](../../specs/0032-partner-orders-and-internal-review.md) — the whole spec, esp. §Status, §Sequencing, §Decisions Applied (D1–D12), §Open Questions, §Recommended Domain-Doc Amendments.
- [`docs/ai/SPEC_TEMPLATE.md`](../../ai/SPEC_TEMPLATE.md) — status vocabulary + Approval Record shape.
- [`docs/tasks/0038-template-assignment-and-segments/01-spec-reconciliation-and-domain-docs.md`](../0038-template-assignment-and-segments/01-spec-reconciliation-and-domain-docs.md) — the reconciliation-targets precedent this task mirrors.
- [`docs/specs/0033-external-order-portal.md`](../../specs/0033-external-order-portal.md) — the paired spec; the §Boundary ownership matrix must stay identical in both.

## Scope

1. **Re-verify the spec's "verified current state" claims** (spec §Context) against the live tree —
   the seams were all confirmed when this task set was authored, but re-check at execution time:
   `attendees.source` includes `order_portal`; `assigned_items` reserves `order_id` (comment);
   `items.assignment_scope` values; `custom_fields.portal_editable`; `partner_orders_per_event` plan
   limit with usage pinned to `0` in `packages/billing/src/over-limit/limit-usage-read-model.ts`;
   `order_page`/`order_email` in `packages/validation/src/templates/template-definitions.ts` with
   empty required-blocks entries; `packages/auth/src/access-key/access-key.ts` helpers; the shipped
   assigned-item review lifecycle. Record any drift and reconcile before approving.
2. **Close the spec's three open questions** (owner decision; recorded defaults):
   - *Guestlist email-required setting*: no such core setting exists in code — MVP portal behavior is
     email optional unless a required custom field of type `email` is configured. Confirm the
     custom-field route as the product answer (a 0026 follow-up stays possible later).
   - *Draft-order deletion permission*: keep `order.delete` as its own key as specced; re-confirm at
     implementation review.
   - *Order-email templated rendering follow-up timing*: explicitly non-blocking; leave as a named
     follow-up spec.
3. **Confirm the sequencing decisions** in §Sequencing (order-page rendering is MVP via the 0037
   spine; order-email rendering is follow-up; `template_assignments` is not extended — selection is
   the direct `orders.portal_template_id`).
4. **Record the §Recommended Domain-Doc Amendments as reconciliation targets** (applied with the
   implementation, not by this task): `docs/domains/orders.md` (status set, access-key model,
   strict-approve, 12-key permission list, allocation scope), `docs/domains/items.md`,
   `docs/domains/activity.md`, `docs/ai/CONVENTIONS.md` §Token and Code Conventions (order portal
   links use the stored access-key model, 0037 precedent), `docs/domains/attendees.md` +
   `docs/product/mvp.md`, `docs/domains/partners.md`.
5. **Set spec status to approved and add the Approval Record**, noting the OQ resolutions and the
   pairing with 0033 (whose own gate is [0033 task 01](../0033-external-partner-order-portal/01-spec-audit-and-portal-contract.md)).

## Out of scope

- Any code, schema, or migration change (tasks 02+).
- Editing the domain docs themselves (targets are recorded here; edits land with the implementation).
- Promoting or editing spec 0033 (owned by the 0033 folder's task 01).

## Implementation notes

- The spec deliberately deviates from `docs/domains/orders.md` (status set, credential model,
  permission list) — the deviations are intentional and listed in §Recommended Domain-Doc Amendments;
  do not "fix" the spec back toward the stale domain doc.
- Locked decisions that must survive this audit unchanged: one item catalog with two request scopes;
  no free-text partner requests; no separate request table; stored 0037-style access key (no hashed
  or expiring token table); seven stored statuses with derived badges; strict zero-pending approve;
  approval ≠ fulfillment; fixed transactional emails for MVP; direct template selector with required
  functional blocks.

## Acceptance criteria

- [ ] Every §Context "verified current state" claim re-checked at execution time; drift (if any)
      reconciled in the spec before approval.
- [ ] The three open questions carry recorded owner decisions matching the defaults above (or an
      explicit, documented override).
- [ ] Spec status is `approved` with an Approval Record naming date, owner, and OQ resolutions.
- [ ] Domain-doc amendment targets recorded (file + change, one line each) for the implementation
      passes to apply.
- [ ] The §Boundary ownership matrix is byte-identical in 0032 and 0033.

## Tests

None (docs-only task). The gate is the Approval Record plus this file's checklist.

## Dependencies & order

- **Depends on:** — (first task; owner availability for sign-off).
- **Blocks:** every other task in this folder, and transitively the 0033 folder (its task 01 requires
  this spec pair to be stable).
