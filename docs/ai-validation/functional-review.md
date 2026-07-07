# Runsheet — Functional Review

Behavioural correctness from the 2026-07-07 validation: broken flows, validation,
persistence, data behaviour, network/console. Finding IDs link to
[`findings.md`](./findings.md).

## Broken / degraded flows
- **Approve/Decline attendee (AI-VAL-002, High).** Mutation succeeds (`ApproveAttendee` → 200, `status:"APPROVED"`) but the detail view keeps showing "Pending review" with no toast until a manual reload. The core approval workflow *appears* broken even though the data changes. Highest-impact functional defect.
- **Reactive freshness after create (AI-VAL-003, Medium).** Event sidebar attendee/guest counts and the Partners list don't update after creating records (they do after a reload). Members refreshes correctly, so it's an inconsistency, not a global failure.
- **Check-in React key collisions (AI-VAL-004, Medium).** Duplicate-key warnings escalate on load→search→select. Risk of duplicated/omitted queue rows in a live-critical surface.

## Validation
- **Working:** required-name on Create partner ("Partner name is required."), required-name + on-submit email format on Create attendee ("Enter a valid email address."), empty-email on Invite ("Enter a valid email and workspace role."), required event name/show-day/guestlist gating on Create event.
- **Gaps:**
  - Malformed invite email → **no feedback** and no submit (AI-VAL-007).
  - Partner Website accepts `notaurl` — **no URL validation**, persisted and rendered as a link (AI-VAL-008).
  - Create-attendee "Draft summary" doesn't reflect the invalid email (AI-VAL-011).

## Persistence (verified via reload)
- Create event → persisted (visible after reload as event #4).
- Create attendee (GUE-1) → persisted; appears in list + audit history.
- Approve CRW-6 → persisted server-side (Approved after reload; Approved group 49→50).
- Create template → persisted (`/new` → `/:id`, "Last saved" set).
- Create partner → persisted (Active 5→6 after reload).
- Send invite → persisted (Members 5→6, Activity logged "invited … as Viewer · Email sent · pending acceptance").
- **All writes reach the server correctly.** The functional problems are on the **read/reactive** side (cache not invalidated), not data loss.

## Incorrect / surprising data behaviour
- Events list "Attendees" column always "—" though counts exist elsewhere (AI-VAL-010).
- Attendee status-filter group badges show unfiltered totals (AI-VAL-012).
- Manually-created attendee is "Approved" despite a "Draft" chip in the form (AI-VAL-030) — confirm intended.
- Partner read view shows placeholder strings for empty fields (AI-VAL-016) — display bug, not stored data.

## Network
- All GraphQL operations observed returned **HTTP 200** (persisted-query POSTs to `/graphql`). Mutation responses contain the updated entity (e.g. approve returns the full attendee with new status) — the server is doing the right thing; the client just doesn't always apply it.
- No failed (4xx/5xx) API calls during authenticated use except the expected pre-auth `401 /auth/refresh`.

## Console errors
- **Login (pre-auth):** `401 /auth/refresh` ×2 — expected but noisy (AI-VAL-025).
- **Check-in:** React "two children with the same key" ×N, escalating (AI-VAL-004).
- **All other dashboard pages tested:** clean (only the 2 auth-refresh entries carried over).
- **External app + marketing web:** no console errors.
- No uncaught exceptions, hydration errors, or React error boundaries triggered.

## Permissions / security (as the Owner account)
- Could not test cross-role enforcement without other logins, but the **UI-level guards are correct**: own Owner role control disabled, no self-remove, "Leave workspace" gated on a second Owner, event-access UI adapts to the selected role. Type-to-confirm on deactivation. External links carry `rel="noopener noreferrer"`. Login prefill is dev-gated. (Backend authorization was not independently exercised — see limitations in the README.)
- **Risk to flag:** Invite defaulting to Owner (AI-VAL-006) is a privilege-escalation footgun even though the mechanism is sound.

## Not covered functionally
- Register/forgot/reset/verify/invite-accept end-to-end; Google OAuth; billing; multi-day date editing; logo/password/session/notification mutations; workspace switching; bulk actions (none found); sorting-order correctness; behaviour at large data volumes.
