# Runsheet — UX / UI Review

Cross-cutting UX/UI observations from the 2026-07-07 validation. Finding IDs link
to [`findings.md`](./findings.md). Overall the product is **visually polished and
information-dense in a good way**; most issues are consistency and feedback gaps
rather than broken layout.

## Navigation
- **Clear two-level model:** workspace nav (Events, Partners, Workspace: Activity/Members/Settings) and an event-scoped nav (Overview, Attendees + per-guestlist, Templates, Check-in, Settings) with a "Switch event" control and "Back to events". Breadcrumbs are present and consistent.
- Keyboard tab order follows the visual sidebar order; nav is reachable and logical.
- **Gap:** the Overview landing (the first thing you see per event) is an empty placeholder (AI-VAL-001) — a jarring first impression for a core object.
- Detail surfaces are inconsistent in pattern: Members/Partners use a right-hand **inspector drawer** at a `/:id` URL while the list stays visible; Attendees/Templates use full-page detail. Both are fine but the mixed model is worth a deliberate decision.

## Forms
- **Strong pattern:** progressive requirements on Create event (dynamic footer hint + disabled→"Ready to create" submit) and the Create-attendee "Draft summary" side panel. This is genuinely good UX.
- **Feedback gaps:**
  - Create-attendee summary claims "Ready to create / No issues" while the email is invalid (AI-VAL-011).
  - Invite with a malformed email does nothing and says nothing (AI-VAL-007).
  - Account/Profile opens pre-"dirty" (AI-VAL-005).
- **Validation timing:** errors appear on submit, not on blur/change — acceptable, but pair it with a synced summary (see AI-VAL-011).
- **Placeholders-as-values:** the partner read view shows input placeholders where empty values should read "—" (AI-VAL-016).
- **Risky default:** Invite pre-selects the Owner role (AI-VAL-006).

## Tables & lists
- Rich, scannable rows (avatars, sub-labels, badges, counts, inline actions). Search + filters persist to the URL (`?search=`, `?status=`, `?events=`) — good for sharing/refresh.
- Excellent empty/no-results states with clear recovery actions (Clear search / Reset filters).
- **Issues:** events "Attendees" column always "—" (AI-VAL-010); attendee status-filter leaves group counts unfiltered (AI-VAL-012); empty card + empty groups shown together (AI-VAL-019); no bulk actions and a misleading mobile checkbox affordance (AI-VAL-024).

## Dialogs / drawers
- Consistent modal behaviour: Escape closes, focus is trapped, and **focus returns to the trigger** (verified on the template Preview modal) — good accessibility.
- Destructive confirmations are well-designed: **type-to-confirm** for workspace deactivation, reversibility language for archive/deactivate.
- **Issues:** a genuinely-dirty form should confirm on Escape/close (AI-VAL-026); destructive confirm should be `alertdialog` (AI-VAL-032).

## Empty states
- Among the best parts of the app: events, attendees, templates, partners, and the external app all have purposeful empty states with icon + explanation + next action.
- **Exception:** the "empty card + empty groups" duplication on attendees (AI-VAL-019).

## Loading states
- Navigation is fast on dev; no jarring flashes observed. (Skeletons/spinners were not explicitly stress-tested under throttling — not deeply covered.)

## Error states
- The external app's error/unavailable states are exemplary (branded, clear, actionable).
- Inside the dashboard, the weak spots are **silent successes/failures**: the Approve action shows nothing though it worked (AI-VAL-002), and some mutations lack a success toast (AI-VAL-022).

## Copy
- Generally clear and helpful (field descriptions, hints, reversibility notes).
- **Snags:** dev placeholder "will appear here in a later task" (AI-VAL-001); "Delete event" that doesn't delete (AI-VAL-009); "1 specific events" (AI-VAL-028); "Recorded activity" (AI-VAL-017); "PARTNER" meaning guestlist (AI-VAL-021); "All changes saved" before first save (AI-VAL-027).

## Consistency
- **Date/time formatting is the biggest consistency gap** — at least six formats/locales across surfaces (AI-VAL-018).
- Count-badge rendering is inconsistent: spaced in tabs ("Remarks 1") but glued in headings ("Assigned items3") (AI-VAL-015).
- base-ui comboboxes consistently leak their raw value (UUID/enum) into the a11y tree (AI-VAL-013).

## Responsive behaviour
- **Good.** At 390×844: events list becomes cards, attendee list keeps grouping, create-event uses full-width fields with a sticky footer CTA, and the sidebar collapses into a left drawer overlay. **No horizontal overflow** on any page tested.
- The one mobile-specific snag is the non-functional checkbox-like square on attendee cards (AI-VAL-024).
