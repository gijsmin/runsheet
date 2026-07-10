# 09. Dashboard Orders area

> **Superseded in part (Revision B, 2026-07-09):** this task shipped as written (six-tab detail:
> overview / configuration / attendees / items / portal / activity). The spec's rewritten §UI Notes
> now mandates attendee-detail parity — tabs **Overview / Attendees / Remarks / History**, summary
> sidebar, inline editing — delivered by [task 14](14-order-detail-attendee-parity.md) (with backend
> from [11](11-order-identity-and-editing-extensions.md)/[12](12-order-custom-fields.md)/[13](13-order-remarks.md)).
> The route+nav, order list, create flow, send dialog, and `portal_editable` toggle from this task
> remain current.

## Objective

Build the internal Orders surfaces: an event-scoped route group + nav entry, the order list, the
order detail (overview / attendees / items & services / portal & template / activity), the
configuration + send flow, and the guestlist custom-field `portal_editable` toggle — all
permission-aware, using gql.tada hooks and the design system.

## Source files & docs

- Spec §UI Notes (authoritative surface list), D10 (coverage gate + config surface), §Permissions.
- The members-list DataTable pattern (`apps/dashboard`) for the order list; the shipped
  attendee-detail review bar / combined-decision / partial-grant components (0029/0035) that the
  review tabs **reuse**.
- Guestlist custom-field settings surface (0026) — gains the `portal_editable` toggle
  (`custom_fields.portal_editable` exists in schema, hidden from the dashboard today).
- Task 05/06/07/08 GraphQL fields (counters, queues, badges, portal state, preview).
- [`docs/designs/partners/`](../../designs/partners/) — order-area design references where present;
  follow the design system and existing event-shell layout otherwise.

## Scope

1. **Route + nav:** new event-scoped Orders route group under the event shell (verified: none exists
   today) + sidebar entry, gated by `order.view`; access-limited (not empty) state without it;
   archived event ⇒ read-only.
2. **Order list:** DataTable — `ORD-N`, partner, status badge, derived chips (`Needs review · N`,
   `Overdue`, `Locked`, `Changes requested`), deadline, allocation summary; filters by
   status/partner/overdue.
3. **Order detail — Overview:** status, counters, deadline, instructions, lifecycle actions with
   disabled-reasons (the approve button surfaces the pending-children reason from 05 verbatim).
4. **Order detail — Attendees:** order-filtered attendee rows reusing the shipped review components
   (review bar, combined decisions, partial grants); decline captures an optional row note (06).
5. **Order detail — Items & services:** two labeled sections — *Per-person items* grouped per
   attendee; *Company / event services & logistics* as order-scoped request rows — both with
   approve/decline/revoke + notes and allocation counters. No issue action on order-scoped rows.
6. **Order detail — Portal & template:** template selector (07's validation + preview-as-order),
   portal state, last opened, invite recipients + resend (08), reveal/copy link (one-time response —
   never written to the urql normalized cache or client persistent storage), regenerate with an
   "invalidates all previously shared links" confirm, revoke; **admin warning when a sent order's
   selected template has become unusable** (the dashboard-side counterpart of 0033's
   `templateFallback` — computed internally by validating the selected template, not from portal
   responses).
7. **Order detail — Activity:** existing feed filtered to the order, gated `order.activity.view`.
8. **Configuration:** partner + contact selection (0030 read hooks), allowed-guestlists multi-select,
   allocation editor with per-row scope (`attendee`/`order`) constrained by the item's
   `assignment_scope`, deadline, approval mode, instructions, template selector. **Send dialog**
   surfaces the D10 coverage validation errors verbatim and the recipient list.
9. **Guestlist custom-field settings:** the `portal_editable` toggle ("Partner portal: editable") —
   the config surface the coverage gate depends on.

## Out of scope

- Any portal-facing UI (0033 task 08); `apps/external` is untouched.
- New review components — reuse the shipped ones (D12); only order-filtering wrappers and the note
  input are new.
- Order file uploads, reports, CSV import, reminder emails (future by spec).

## Implementation notes

- **Approval-flow UX rules apply** (established in the shipped review surfaces): short verbs with
  scope captions, no silent permission degradation (an action a role lacks is visibly disabled with
  the reason, never hidden-and-quietly-skipped), "allocations" wording, and no "approve order
  approves everything" shortcut — order approval is only enabled at zero pending children.
- Derived chips come from the API's derived fields (05) — never computed from stored badge columns
  (none exist).
- Permission-aware affordances per key: e.g. Event Guestlist Manager sees review actions on attendee
  rows but no send/approve/portal controls; Check-in Staff sees read-only.
- i18n keys + design tokens only; loading/empty/error states per dashboard conventions.

## Acceptance criteria

- [ ] Nav + routes exist, gated `order.view`; access-limited state without the key; archived events
      read-only.
- [ ] List renders columns/chips/filters from live fields; navigates to detail.
- [ ] Overview shows lifecycle actions with disabled-reasons matching backend gates (approve shows
      the exact pending-children reason; reopen absent on closed orders).
- [ ] Attendees + Items tabs drive real review mutations through the reused components; notes are
      captured on decline and displayed beside row status; order-scoped rows show no issue action.
- [ ] Portal & template tab: selector validates via 07; reveal/copy is one-time and uncached;
      regenerate confirm copy warns about invalidating shared links; revoke + resend work; unusable-
      template warning appears for sent orders whose template went bad.
- [ ] Send dialog blocks with the exact D10 copy when coverage fails; succeeds otherwise and shows
      recipients.
- [ ] `portal_editable` toggle persists per custom field and feeds the send gate.
- [ ] All text via i18n keys; tokens only; no raw permission-string checks in components (use the
      permission hooks).

## Tests

- **Dashboard logic-only:** action-availability helper (status/permission → enabled/disabled +
  reason), counter/chips helpers, allocation-editor scope constraint (item `assignment_scope` →
  allowed scopes).
- **Manual QA:** full three-persona walkthrough (spec §Test Plan): configure → send-gate error →
  fix coverage → send → review with notes → request changes → approve; template editing +
  preview-as-order; link reveal/regenerate/revoke; permission-degradation checks per role.

## Dependencies & order

- **Depends on:** 05, 06, 07, 08 (fields, review helpers, template contract, resend). **Blocks:** 10
  (manual QA rides on this).

## Safety checks

- UI permission affordances are convenience — every action is enforced server-side (05/06); nothing
  in this task may bypass or soften a backend gate.
- The revealed portal URL is never persisted client-side (no normalized-cache write, no
  localStorage); copy action reads from the one-time mutation response only.
- No component ever receives or renders `access_key` — only the reveal mutation's URL payload.
