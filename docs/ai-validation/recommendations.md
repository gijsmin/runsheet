# Runsheet — Prioritized Recommendations

Action plan derived from the 2026-07-07 validation. Finding IDs link to
[`findings.md`](./findings.md). No launch **Blockers** were found (no data loss,
crash, or security breach), but two items should be fixed before launch because
they make core workflows *look* broken.

## Launch blockers
_None._ The app persists all data correctly and has no crashing or security-breaking defects at the tested access level.

## Should fix before launch
Ordered by user impact.

1. **Make Approve/Decline update the UI + confirm (AI-VAL-002).** Today a successful approval looks like a no-op. Update the cache from the mutation result (or refetch) and show a success toast. *Highest impact.*
2. **Standardise post-mutation cache invalidation (AI-VAL-003).** Make attendee-create and partner-create refresh counts/lists like Members already does. Same root cause as #1.
3. **Ship or hide the Event Overview (AI-VAL-001).** The default landing tab of every event shows dev placeholder copy. At minimum redirect Overview → Attendees and remove "will appear here in a later task".
4. **Fix Check-in duplicate React keys (AI-VAL-004).** A door-critical surface throwing key warnings risks duplicated/omitted queue rows.
5. **Fix Account/Profile false-dirty (AI-VAL-005).** Seed the form baseline (incl. timezone) so it doesn't open with a spurious "unsaved changes".
6. **Default Invite to least privilege (AI-VAL-006).** Change the default role from Owner to Viewer/Member (privilege-escalation footgun).
7. **Give malformed-email invites feedback (AI-VAL-007)** and **validate the partner Website (AI-VAL-008).** Two silent validation gaps that produce stuck users / bad data.
8. **Fix the "Delete event" semantics/label (AI-VAL-009).** A destructive-looking action that only hides is a trust/clarity risk; align label with behaviour.
9. **Populate the Events "Attendees" column (AI-VAL-010),** or remove it.

## Next iteration
- Sync the Create-attendee Draft summary with real validation (AI-VAL-011).
- Recompute attendee status-group counts under the active filter (AI-VAL-012).
- Association of validation errors with fields — `aria-invalid`/`aria-describedby` (AI-VAL-014).
- Stop base-ui comboboxes leaking raw UUID/enum values to the a11y tree (AI-VAL-013).
- Replace generic "Recorded activity" audit entries with specific copy (AI-VAL-017).
- Decide on and implement (or remove the affordance for) bulk attendee actions (AI-VAL-024).
- Guard dirty forms on Escape/close with a discard confirm (AI-VAL-026).
- Publish/assign a template end-to-end and validate the rendered external briefing (coverage gap, not a defect).

## Quick wins (small, low-risk)
- "1 specific events" → singular (AI-VAL-028).
- Heading count spacing "Assigned items3" → "Assigned items · 3" (AI-VAL-015).
- Partner read view: show "—" instead of input placeholders (AI-VAL-016).
- De-dupe / silence the pre-auth `401 /auth/refresh` console errors (AI-VAL-025).
- Pristine template "All changes saved" → "Not saved yet" until first save (AI-VAL-027).
- Remove the stray "Save changes" label from the create-partner drawer (AI-VAL-029).
- Pending-invite avatar alt should not repeat the email (AI-VAL-020).
- Destructive confirm → `role="alertdialog"` (AI-VAL-032).

## Deeper product improvements
- **Unify date/time formatting (AI-VAL-018).** One locale-aware utility + a consistent relative-vs-absolute policy. Touches nearly every surface.
- **Consistent write-feedback system.** A shared success/failure toast + cache-update convention for every mutation would resolve AI-VAL-002/003/022 in one stroke.
- **Detail-surface consistency.** Decide between inspector-drawer (Members/Partners) and full-page (Attendees/Templates) detail patterns.
- **Terminology audit.** Resolve "Partner" (guestlist in briefings vs the Partners module) — AI-VAL-021.
- **Accessibility pass** on the systemic combobox and validation-association patterns, plus a dark-mode contrast check.
- **Scale testing** of the attendee list (virtualization/pagination) before large events (AI-VAL-023).

## Suggested sequencing
1. One PR for the **write-feedback + cache-invalidation** system (fixes AI-VAL-002, 003, 022 together).
2. One PR for **Overview + Check-in keys + Account false-dirty** (AI-VAL-001, 004, 005).
3. One PR for **validation/security polish** (AI-VAL-006, 007, 008, 009, 011).
4. Batch the **quick wins** and the **a11y** items.
