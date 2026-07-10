# 14. Order detail — attendee-detail parity

## Objective

Rebuild the order detail page in the Attendee Detail product language (spec §UI Notes, Revision B —
binding): same shell, `{-$tab}` URL tabs **Overview / Attendees / Remarks / History**, summary
sidebar, inline editing, attendee-style remarks and history, and the shipped allocation/review
machinery for both request scopes. Supersedes the v1 six-tab layout
(overview / configuration / attendees / items / portal / activity) shipped by task 09.

## Source files & docs

- Spec §UI Notes (Revision B — authoritative), §Revision B, §Test Plan (mixed-scope scenario).
- **The pattern source, Attendee Detail** (`apps/dashboard/src/modules/attendees/`):
  - Shell/header/tabs: `components/attendee-detail-page/attendee-detail-page.tsx`,
    `attendee-detail-header.tsx` (context bar :56, header :381, `DecisionButtons` :221, mobile
    actions :466), `attendee-detail-tabs.tsx` (+ `TabCountBadge`); route
    `routes/_app/$workspaceSlug/events/$eventSlug/attendees/$guestlistSlug/$attendeeId/{-$tab}.tsx`
    (`routeShell.surface: "workspace"`, tab in the optional path segment).
  - Overview: `overview-panel.tsx` (2-col + sticky sidebar), `sections/summary-section.tsx`,
    `sections/details-section.tsx`, `editable-detail-row.tsx`, `@/components/inline-edit`
    (`InlineEditableValue`), `sections/latest-remarks-section.tsx`, `sections/latest-history-section.tsx`,
    card primitives in `attendee-detail-page-blocks.tsx`.
  - Review/allocation (presentational, injected handlers — reuse, do not fork):
    `components/item-assignment/item-assignment-table.tsx` (`AssignedItemsAllocationTable`,
    `mode="detail"`), `item-assignment/allocation-cell-popover.tsx` (`AllocationCellPopover` —
    approve-N, partial grant "Approve X · decline Y", approved-quantity `CountInput`,
    `requestedBySource` already anticipates partner orders), `attendee-items-matrix-row-menu.tsx`;
    handler contract `AttendeeDetailItemEditing` (`attendee-detail-view-model.ts:183-250`).
  - Remarks: `attendee-remarks-tab.tsx`, `attendee-remark-composer.tsx`, `attendee-remark-card.tsx`.
  - History: `history-panel.tsx` → shared `@/modules/activity/components/activity-timeline`.
- **The surface being rebuilt** (`apps/dashboard/src/modules/orders/`): `components/order-detail-page.tsx`,
  `order-overview-tab.tsx`, `order-config-tab.tsx`, `order-attendees-tab.tsx`, `order-items-tab.tsx`,
  `order-portal-tab.tsx`, `order-activity-tab.tsx`, `decline-note-dialog.tsx`, `order-send-dialog.tsx`,
  `lib/order-actions.ts`, hooks in `api/`; route
  `routes/_app/$workspaceSlug/events/$eventSlug/orders/$orderId.tsx` (`?tab=` search param today).
- Backend fields/mutations from 11 (name, partner draft-only, primary contact, manual attach),
  12 (custom fields), 13 (remarks).

## Scope

1. **Route + tabs:** convert `$orderId.tsx` to the `{-$tab}` optional-segment pattern (redirect old
   `?tab=` URLs); tabs exactly `overview` / `attendees` / `remarks` (count pill) / `history`, via the
   attendee tab components' pattern. Delete the `configuration` / `items` / `portal` tab routes-keys.
2. **Header:** context bar with back-to-orders pill; title = order `name` inline-editable
   (`EditableName` pattern; placeholder/fallback = partner name), `ORD-N` mono pill, status badge,
   derived chips + deadline chip; right cluster = primary lifecycle actions from
   `getOrderActionAvailability` (short verbs, scope captions, disabled-with-reason — approve carries
   the backend pending-children reason verbatim) + actions menu (send/resend invite, reveal/copy
   link — one-time, uncached —, regenerate with the invalidate-confirm, revoke portal, close,
   delete draft). Mobile sticky actions per the attendee pattern.
3. **Overview — main column:**
   - Details card, all inline (`EditableDetailRow` types; permission- and status-aware): partner
     (select, **draft-only**, else read row), primary contact (select over the partner's contacts),
     template selector (07's validation states + preview-as-order link + unusable-template warning),
     deadline, approval mode, max attendees, allow-edits-after-submit, instructions (long-text).
   - Order custom fields via the `DetailsSection` pattern (show-more fold, per-type editable rows,
     full value-set rebuild through 12's mutation).
   - **Allocations section, two labeled groups:** *Attendee-assignable* — per-allocation
     `limit / requested / pending / approved / remaining` counters (per date cell where date-scoped)
     with an edit affordance for allocation rows (item, scope, date, limit — scope constrained by
     `items.assignment_scope`) and a link into the Attendees tab for per-person review.
     *Order-level / company services & logistics* — order-scoped request rows reviewed **here**
     through the reused `AssignedItemsAllocationTable` / `AllocationCellPopover` machinery: approve-N
     pending, partial grant, adjust approved quantity (row-per-unit model — the popover's
     `CountInput` semantics), decline/revoke with the optional reviewer note
     (`decline-note-dialog.tsx`), never an issue action.
   - Changes-requested banner; guestlist-access chips.
4. **Overview — sidebar (sticky):** `SummarySection`-pattern rows (status dot, review-state counters,
   deadline, submitted/approved timestamps, portal state + last opened, allocation totals, remarks
   count); recipients card (per-contact invite state, resend, manage, primary star); latest remarks +
   latest history previews with view-all links to their tabs.
5. **Attendees tab:** keep the shipped order-filtered review rows (approve/decline + note) restyled
   to the attendee row language; add **Add attendee** (create flow scoped to the order's allowed
   guestlists, `orderId` preset — 11) and **Remove** (attendee soft delete with confirm), both
   permission-gated (`attendee.create` / `attendee.delete`).
6. **Remarks tab:** the attendee remarks pattern against 13's API — composer, cards with inline
   edit/delete + confirm, internal-only framing, `order.remarks.manage` gating, count pill in the tab.
7. **History tab:** replace the bespoke activity list with the shared `ActivityTimeline`
   (period grouping, `density="scoped"`, load-more), gated `order.activity.view`.
8. **Cleanup:** remove `order-config-tab.tsx`, `order-items-tab.tsx`, `order-portal-tab.tsx`,
   `order-activity-tab.tsx` once their content is absorbed; update the list page row links, i18n keys
   (`orders.detail.tabs.*` → four), and stories/tests.

## Out of scope

- Any backend change (11/12/13 own those); any portal/0033 surface.
- Forking the item-assignment components — extend props only if a gap is proven (e.g. a reviewer-note
  slot in the popover is **not** needed: notes stay on the decline dialog path as shipped).
- Order list/create redesign beyond link/tab updates.

## Implementation notes

- **Approval-flow UX rules apply** (unchanged from 09): no silent permission degradation, "allocations"
  wording, no approve-order-approves-everything shortcut; order approval enabled only at zero pending
  children, with the backend reason verbatim on the disabled state.
- The mixed-scope spec scenario is the design fixture: Crew Wristband (attendee, 50 × Show 1 +
  50 × Show 2, guestlist Crew), Security Tent (order, event-level ×1), Walkie-talkies (order,
  30 × Show 1 + 30 × Show 2). Both groups must read clearly at a glance; the tent/walkie rows expose
  review + quantity controls, never issue.
- Inline commits follow attendee semantics: text save-on-blur/Enter, selects save-on-change,
  quantities debounced; archived event / closed order ⇒ read-only rows (not hidden).
- Reveal/copy stays one-time and uncached (no normalized-cache write, no localStorage) — moving it
  into the actions menu must not change that.

## Acceptance criteria

- [ ] Tabs are exactly Overview / Attendees / Remarks / History in the `{-$tab}` segment; old `?tab=`
      URLs land correctly; configuration/items/portal tabs are gone.
- [ ] Header shows inline-editable name with partner-name fallback; lifecycle actions with
      disabled-reasons; actions menu covers send/resend, reveal/copy, regenerate (confirm), revoke,
      close, delete-draft.
- [ ] Overview edits every Revision B field inline (partner draft-only, primary contact, template,
      deadline, approval mode, cap, allow-edits, instructions, custom fields) — no separate
      configuration form remains.
- [ ] Allocation section visibly separates attendee-assignable from order-level groups; the
      mixed-scope scenario renders with correct per-date cells; order-level rows support approve-N /
      partial grant / adjust-approved-quantity / decline-with-note / revoke and reject issue.
- [ ] Sidebar summary, recipients card, and latest remarks/history previews present and live.
- [ ] Attendees tab supports review with notes, manual add (scoped guestlists, cap errors surfaced),
      and remove with confirm.
- [ ] Remarks and History tabs match the attendee patterns (composer/cards; shared timeline).
- [ ] Permission-aware affordances per key (Guestlist Manager: review + remarks, no lifecycle/portal;
      Viewer/Check-in: read-only); archived event read-only; i18n keys + tokens only.

## Tests

- **Dashboard logic-only:** tab-segment mapping + legacy `?tab=` redirect; action-availability
  (unchanged helper, new placements); allocation grouping/counter helpers (mixed-scope fixture);
  inline-edit commit payload builders (custom-field value-set rebuild).
- **Storybook/play:** overview inline-edit states, allocation groups (incl. blocked/full), remarks
  add/edit/delete, per-permission variants, mobile bounded-scroll behavior.
- **Manual QA:** the three spec personas plus the mixed-scope scenario end-to-end on this page.

## Dependencies & order

- **Depends on:** 11, 12, 13 (fields + mutations). **Blocks:** —. Final task of the Revision B set.

## Safety checks

- UI affordances are convenience — every action stays server-enforced; nothing here may soften a
  backend gate (strict approve, draft-only partner change, closed read-only).
- The revealed portal URL is never persisted client-side; no component receives `access_key`.
- Remark bodies and custom-field values never leave the order surfaces (no analytics/log payloads).
