# Runsheet — Detailed Findings

Full defect list from the 2026-07-07 browser validation (commit `1cae2b6b`).
Grouped by severity, then ordered roughly by module. Every finding was reproduced
in the browser unless explicitly marked *speculative* or *verify*.

**Totals:** 2 High · 10 Medium · 14 Low · 6 Nit = **32 findings**. No Critical.

Legend — **Launch**: Blocker / Should-fix / Nice-to-have. **Confidence**: High / Medium / Low.

Screenshots referenced live in [`./screenshots/`](./screenshots/).

---

## HIGH

### AI-VAL-001 — Event Overview is an unimplemented placeholder for every event
- **Severity:** High · **Category:** Functional / Copy · **Launch:** Should fix before launch · **Confidence:** High
- **Module / route:** Events → Event detail → Overview — `/runsheet/events/:slug`
- **Viewport:** Desktop 1440×900
- **Steps:** Open any event (tested new `AI Validation Test Event` and seeded `Riverside Live Sessions` with 70 attendees) → land on the default **Overview** tab.
- **Expected:** The event's landing tab shows an event summary (dates, guestlist/attendee counts, status, quick actions).
- **Actual:** Both events render only: heading "Overview" + paragraph *"The overview for &lt;Event&gt; will appear here in a later task."* The default landing page of every event is empty and leaks internal roadmap language ("in a later task") to end users.
- **Evidence:** `screenshots/05-event-overview-stub.png`; identical text on the seeded 70-attendee event.
- **Suggested fix:** Build the overview, or until then redirect Overview → Attendees and remove the "in a later task" copy so users never see a dev placeholder.

### AI-VAL-002 — Approve/Decline succeeds on the server but the attendee UI never updates (no feedback)
- **Severity:** High · **Category:** Functional / Data / Feedback · **Launch:** Should fix before launch · **Confidence:** High
- **Module / route:** Attendees → detail — `…/attendees/all/CRW-6`
- **Steps:** Open a Pending-review attendee (Karla Kreiger, CRW-6) → click **Approve**.
- **Expected:** Status badge flips to "Approved", a success toast confirms, the record summary + list counts update.
- **Actual:** The `ApproveAttendee` GraphQL mutation returns **200 with `"status":"APPROVED"`** (confirmed in the network panel), but the header badge and "Record summary" both stay **"Pending review"**, and **no toast** appears. Only a manual page reload reveals "Approved". To an operator the action looks like it failed — they will likely click Approve again.
- **Evidence:** Network request `ApproveAttendee` response body `{"data":{"approveAttendee":{…"status":"APPROVED"…}}}`; `screenshots/07-attendee-detail-pending.png` (pre-click). Reload confirmed server state = Approved.
- **Suggested fix:** Update the urql cache from the mutation result (or refetch the attendee + affected lists) and show a success toast. This is the sharpest instance of the systemic cache issue in AI-VAL-003.

---

## MEDIUM

### AI-VAL-003 — Lists/counts are not reactively invalidated after mutations (inconsistent across modules)
- **Severity:** Medium · **Category:** Data / Functional · **Launch:** Should fix before launch · **Confidence:** High
- **Module / route:** Multiple
- **Steps & Actual:**
  - Create an attendee → the event **sidebar** "Attendees"/"Guests" counts stay **0** while the list header correctly shows "1 of 1".
  - Create a partner → the Partners list still shows **"Active 5"** and omits the new row until a manual reload (then "Active 6").
  - (Approve case = AI-VAL-002.)
- **Contrast:** The **Members** list *does* refresh after Invite (5→6). So cache invalidation is implemented in some flows and missing in others.
- **Expected:** After a create/mutation, all views of that data (counts, lists, sidebars) reflect it without a reload.
- **Evidence:** `screenshots/11-partner-detail.png` (list shows "Active 5" beside the just-created partner); sidebar "Attendees 0 / Guests 0" after creating GUE-1.
- **Suggested fix:** Standardise cache invalidation/refetch after mutations (urql `additionalTypenames`/manual cache updates) so every module behaves like Members.

### AI-VAL-004 — Check-in page emits React "duplicate key" errors (escalating on interaction)
- **Severity:** Medium · **Category:** Functional / Error handling / Console · **Launch:** Should fix before launch · **Confidence:** High
- **Module / route:** Check-in — `…/check-in`
- **Steps:** Open Check-in → observe console (4 errors) → type a search (`?q=Karla`, 5) → select an attendee (→ 11).
- **Expected:** No console errors; list keys unique.
- **Actual:** Repeated `Warning: Encountered two children with the same key` from React. This is the only page in the app that emits them (attendee lists were clean). Duplicate keys can cause rows to be duplicated/omitted or misrender on updates — risky for a check-in queue used at the door.
- **Evidence:** `browser_console_messages` (4→5→11 errors); `screenshots/12-checkin-console.png`, `13-checkin-search.png`, `14-checkin-detail.png`.
- **Suggested fix:** Give queue/list items a stable unique key (e.g. attendee id, not index or guestlist). Investigate whether an attendee appears in multiple show-day/group buckets.

### AI-VAL-005 — Account → Profile opens already "dirty" with no user edits
- **Severity:** Medium · **Category:** Functional / UX · **Launch:** Should fix before launch · **Confidence:** High
- **Module / route:** Account modal — `/runsheet/events?account=profile`
- **Steps:** User menu → **Account** → Profile tab (do nothing).
- **Expected:** A freshly-loaded form is pristine; Save is disabled until a real change.
- **Actual:** The form shows **"You have unsaved changes"** with Save/Cancel active immediately. Fields are loaded correctly (firstName `Admin`, lastName `User`, email, Language `EN`) but **Timezone is empty** — the dirty check appears to initialise against a default that mismatches the loaded/empty timezone. Users get a spurious unsaved-changes prompt.
- **Evidence:** `screenshots/15-account-profile-dirty.png`; input values verified via DOM (`firstName=Admin`, `lastName=User`, `timezone=""`).
- **Suggested fix:** Seed the form's default/baseline from the loaded values (including timezone) so `isDirty` starts false. Secondary: Escape closed the "dirty" dialog with no discard confirmation (see AI-VAL-026).

### AI-VAL-006 — Invite dialog defaults the workspace role to Owner
- **Severity:** Medium · **Category:** Security / UX · **Launch:** Should fix before launch · **Confidence:** High
- **Module / route:** Members → Invite member dialog — `/runsheet/members`
- **Steps:** Click **Invite member** → observe the pre-selected role.
- **Expected:** Least-privilege default (e.g. Viewer) or no default (force explicit choice), given the sensitivity.
- **Actual:** Role pre-selects **Owner** ("Full control of workspace, billing, members, and every event"). A hurried admin who just types an email and clicks Send grants full ownership.
- **Evidence:** Invite dialog snapshot (`combobox "Workspace role" … Owner`).
- **Suggested fix:** Default to Viewer (or Member), and/or require the role to be explicitly chosen before Send enables.

### AI-VAL-007 — Malformed invite email fails silently (no error, no submit)
- **Severity:** Medium · **Category:** Validation / Error handling · **Launch:** Should fix before launch · **Confidence:** High
- **Module / route:** Members → Invite member dialog
- **Steps:** Open Invite → type `bad-email` → click **Send invite**.
- **Expected:** An inline "enter a valid email" error, like the empty case shows.
- **Actual:** Nothing happens — dialog stays open, **no inline error**, `aria-invalid="false"`, no toast. (Empty email *does* show "Enter a valid email and workspace role.") The native `type=email` reports `typeMismatch=true` but the custom submit guard swallows it with no message, leaving the user stuck.
- **Evidence:** DOM check: `email.validity.typeMismatch=true`, `aria-invalid="false"`, dialog error text absent. No member row created (data safe).
- **Suggested fix:** Validate email format in the submit guard and surface the same inline error used for the empty case; set `aria-invalid`.

### AI-VAL-008 — Partner "Website" accepts an invalid URL with no validation
- **Severity:** Medium · **Category:** Validation / Data · **Launch:** Should fix before launch · **Confidence:** High
- **Module / route:** Partners → Create partner drawer — `/runsheet/partners/new`
- **Steps:** Create a partner with Website = `notaurl` (name filled) → **Create partner**.
- **Expected:** URL-format validation rejects `notaurl`, or it is normalised.
- **Actual:** Saved successfully; detail shows Website `notaurl`; the partners list renders website as an external `<a href="https://…">`, so a malformed value becomes a broken outbound link.
- **Evidence:** `screenshots/11-partner-detail.png` (WEBSITE `notaurl`).
- **Suggested fix:** Validate/normalise the website field (require a parseable URL or prepend scheme) before save.

### AI-VAL-009 — "Delete event" is actually a soft-hide, mislabeled and overlapping "Archive"
- **Severity:** Medium · **Category:** Copy / UX · **Launch:** Should fix before launch · **Confidence:** High
- **Module / route:** Event Settings → Danger zone — `…/settings`
- **Steps:** Open an event's Settings → read the Danger zone.
- **Expected:** "Delete" removes; "Archive" preserves — clearly distinct outcomes.
- **Actual:** Two similar destructive actions: **Archive event** ("read-only while keeping historical data") and **Delete event** whose own description is *"Hide this event from normal lists while preserving its records."* So "Delete" does **not** delete (records preserved) and heavily overlaps Archive. The "Delete" label implies permanence it doesn't have.
- **Evidence:** Event Settings danger-zone text (captured via DOM). *(Not executed.)*
- **Suggested fix:** Rename to match behaviour (e.g. "Hide event") or make Delete truly delete with a stronger confirm; clarify how it differs from Archive.

### AI-VAL-010 — Events list "Attendees" column is always "—" (never populated)
- **Severity:** Medium · **Category:** Data · **Launch:** Should fix before launch · **Confidence:** High
- **Module / route:** Events list — `/runsheet/events`
- **Steps:** View the events table (desktop or mobile).
- **Expected:** Riverside Live Sessions (which has 70 attendees) shows a count.
- **Actual:** Every row's **Attendees** cell shows "—", including the 70-attendee event. The column exists but is never wired to a count. (The per-event nav counts *do* load correctly — so the data exists.)
- **Evidence:** `screenshots/02-events-list-desktop.png`, `16-mobile-events.png`, `22-keyboard-focus.png` (all show "—").
- **Suggested fix:** Populate the column from the same aggregate used by the event nav, or drop the column until wired.

### AI-VAL-011 — Create-attendee "Draft summary" reports "Ready to create / No issues" while the form is invalid
- **Severity:** Medium · **Category:** Validation / UX · **Launch:** Nice to have · **Confidence:** High
- **Module / route:** Create attendee — `…/attendees/all/new`
- **Steps:** Enter a name + an invalid email (`not-an-email`) → observe the right-hand "Draft summary" panel → click Create.
- **Expected:** The summary reflects the invalid state ("fix email").
- **Actual:** The summary shows **"Ready to create"**, Issues **"No issues"**, Required fields **"Complete"** — even though submit is blocked. The inline field error ("Enter a valid email address.") only appears **after** clicking Create; the summary panel never syncs. (The email *is* correctly validated on submit — good.)
- **Evidence:** `screenshots/06-create-attendee.png`; summary text captured before/after submit.
- **Suggested fix:** Drive the Draft summary / Issues panel from the same validation state as the submit guard so it flags the email proactively.

### AI-VAL-012 — Attendee status-filter leaves sibling group counts unfiltered
- **Severity:** Medium · **Category:** UX / Data · **Launch:** Nice to have · **Confidence:** High
- **Module / route:** Attendees list — `…/attendees/all?status=DECLINED`
- **Steps:** Filter by Status = Declined (0 declined) → observe the status-group accordions below the "No matching attendees" card.
- **Expected:** Under a Declined filter, non-matching groups are hidden or show 0.
- **Actual:** Header shows "0 of 0", but the **Approved group still shows "· 1"** (its unfiltered total) with no row rendered — the badge contradicts the filtered result. By contrast, a **search** filter *does* update the group counts correctly (Approved "· 0"). So the bug is specific to the status filter.
- **Evidence:** `screenshots/03-events-empty-search.png` (pattern); status=DECLINED snapshot showing "Approved · 1" over "0 of 0".
- **Suggested fix:** Recompute group counts against the active status filter (or hide non-matching groups); also avoid rendering both the empty-state card and the empty groups together (see AI-VAL-019).

---

## LOW

### AI-VAL-013 — base-ui comboboxes leak the raw option value (UUID/enum) in an adjacent textbox
- **Severity:** Low · **Category:** UI / Accessibility · **Launch:** Nice to have · **Confidence:** High
- **Where:** Create-attendee Guestlist (`2097be15-…`), Invite Workspace-role (`98b3a706-…`) & Event-role (`c4ec5bf1-…`), Create-partner Type (`AGENCY`).
- **Actual:** Each combobox renders a sibling textbox exposing the raw stored value (a UUID, or the uppercase enum) in the accessibility tree; screen readers read the UUID instead of the label. Consistent base-ui pattern across the app.
- **Suggested fix:** Hide the value input from the a11y tree (or bind the visible label), so only the human label is exposed. (Matches prior notes on base-ui combobox value rendering.)

### AI-VAL-014 — Validation errors are shown as text but not linked to the input (`aria-invalid`/`aria-describedby`)
- **Severity:** Low · **Category:** Accessibility · **Launch:** Nice to have · **Confidence:** High
- **Where:** Partner name ("Partner name is required."), Invite email, others.
- **Actual:** On failed submit the visible error text appears, but the offending input keeps `aria-invalid="false"`/unset and no `aria-describedby` links the message. Screen-reader users may not have the error associated with the field.
- **Suggested fix:** Set `aria-invalid` and `aria-describedby` on invalid fields.

### AI-VAL-015 — Section headings glue the count with no separator ("Assigned items3", "Related attendees1")
- **Severity:** Low · **Category:** Accessibility / UI / Copy · **Launch:** Nice to have · **Confidence:** High
- **Module / route:** Attendee detail — `…/attendees/all/:id`
- **Actual:** Count badges are concatenated directly onto the heading text → SR reads "Assigned items3", "Related attendees1". Inconsistent with the tab "Remarks 1" (spaced). Also the "3" badge disagrees with the body "2 items · 2 units" (3 counts the qty-0 row).
- **Suggested fix:** Separate the count visually and in the accessible name; reconcile the badge number with the body summary.

### AI-VAL-016 — Read-only partner detail shows input placeholders as if they were values
- **Severity:** Low · **Category:** UX / Data clarity · **Launch:** Nice to have · **Confidence:** High
- **Module / route:** Partner detail — `/runsheet/partners/:id`
- **Actual:** Empty optional fields render their input **placeholder** text ("company.com" for Email domain, "+44 20 0000 0000" for Phone, "Anything the team should know…" for Notes) in near-normal styling, readable as real data.
- **Evidence:** `screenshots/11-partner-detail.png`.
- **Suggested fix:** Render an explicit empty state ("—" / "Not added") for empty fields in the read view.

### AI-VAL-017 — Generic "Recorded activity" entries in audit logs
- **Severity:** Low · **Category:** Copy / Observability · **Launch:** Nice to have · **Confidence:** High
- **Where:** Attendee History and workspace Activity.
- **Actual:** Several audit entries render as just **"Recorded activity"** with no detail of what changed, alongside specific ones ("added a remark", "linked …", "invited …"). Looks like a fallback for event types lacking a renderer.
- **Suggested fix:** Add specific copy for each activity type; treat "Recorded activity" as a bug signal, not a shipping label.

### AI-VAL-018 — Inconsistent date/time formatting across the app
- **Severity:** Low · **Category:** UI / Copy / Consistency · **Launch:** Nice to have · **Confidence:** High
- **Observed:** "7 jul" (attendee list, lowercase nl-style), "Jul 7" / "Jul 7, 12:14" (attendee detail), "Mon 15" (check-in remark), "Jun 15 · 04:03" (attendee remark), "May 31, 22:03" (activity), "Yesterday" / "Just now" / "22 min ago" vs "Jun 8" (partners & events "Updated"). Mixed locale, casing, and relative-vs-absolute in the same column.
- **Suggested fix:** Adopt one date/time formatting utility + locale and apply consistently (relative-in-column policy included).

### AI-VAL-019 — Attendee empty/no-results state renders the empty card *and* the empty status groups
- **Severity:** Low · **Category:** UX · **Launch:** Nice to have · **Confidence:** High
- **Module / route:** Attendees list (0 attendees, or filtered to 0)
- **Actual:** Shows a full "No attendees yet" / "No matching attendees" card **and** the Pending/Approved/Declined accordions (all ·0) at the same time — redundant and cluttered.
- **Evidence:** `screenshots/03-events-empty-search.png` (analogous), attendees empty snapshot.
- **Suggested fix:** Show the empty card OR the (collapsed/hidden) groups, not both.

### AI-VAL-020 — Pending-invite rows repeat the email three times in the accessible name
- **Severity:** Low · **Category:** Accessibility · **Launch:** Nice to have · **Confidence:** High
- **Module / route:** Members list — `/runsheet/members`
- **Actual:** A pending invite's row accessible name is the email repeated 3× (avatar alt + name + sub-label all fall back to email). Verbose for screen readers.
- **Suggested fix:** Use distinct alt/label (e.g. "Pending invite" for the avatar) so the email is announced once.

### AI-VAL-021 — Briefing labels the guestlist as "PARTNER", overlapping the Partners module
- **Severity:** Low · **Category:** Copy / UX · **Launch:** Nice to have · **Confidence:** Medium
- **Module / route:** Templates → briefing preview; Attendee-details block
- **Actual:** The rendered briefing labels the attendee's guestlist as **"PARTNER"** (value "Crew"). "Partners" is also a distinct top-level module → terminology collision.
- **Evidence:** `screenshots/09-template-preview.png`.
- **Suggested fix:** Confirm intended domain term; if it means guestlist, label it "Guestlist" to avoid clash.

### AI-VAL-022 — No persistent success confirmation after mutations
- **Severity:** Low · **Category:** Feedback · **Launch:** Nice to have · **Confidence:** Medium
- **Where:** Approve attendee, Send invite, Create partner.
- **Actual:** No success toast was observed after these actions (a Sonner `<Toaster>` region exists). Combined with AI-VAL-002/003 the user often gets no confirmation an action worked.
- **Note:** A toast may auto-dismiss faster than capture — **verify**. Regardless, the Approve case (AI-VAL-002) genuinely shows nothing.
- **Suggested fix:** Ensure consistent success toasts on write actions.

### AI-VAL-023 — Attendee list renders all rows at once (no visible pagination/virtualization)
- **Severity:** Low · **Category:** Performance · **Launch:** Nice to have · **Confidence:** Low (speculative)
- **Module / route:** Attendees list — `…/attendees/all`
- **Actual:** 70 attendees render as "Showing 70 of 70" with no pagination control. Fine at 70; for events with thousands of attendees this could be a render/perf concern.
- **Suggested fix:** Confirm the list virtualizes (row markup uses `data-index`, suggesting it might); if not, add windowing/pagination. **Verify** at scale.

### AI-VAL-024 — No bulk selection/actions; mobile rows show a checkbox-like square that isn't interactive
- **Severity:** Low · **Category:** Functional / UX · **Launch:** Nice to have · **Confidence:** Medium
- **Module / route:** Attendees list (desktop + mobile)
- **Actual:** Desktop rows are single full-row "Open …" buttons — **0 checkboxes** in the DOM at either viewport. On mobile each card shows an empty square on the left that reads as a selection checkbox but is not wired to any selection/bulk-action. So there is no bulk approve/decline/move, and the mobile square is a misleading affordance.
- **Evidence:** `screenshots/18-mobile-attendees.png` (squares); DOM query returns `checkboxCount: 0` desktop and mobile.
- **Suggested fix:** Either implement selection + bulk actions, or remove the checkbox-like square on mobile.

### AI-VAL-025 — `/auth/refresh` returns 401 twice on unauthenticated load (red console)
- **Severity:** Low · **Category:** Error handling · **Launch:** Nice to have · **Confidence:** High
- **Module / route:** Login — `/login`
- **Actual:** Two identical `401 Unauthorized @ /auth/refresh` console errors on the pre-auth login page. Expected when unauthenticated, but it's duplicated and surfaces as console errors on the very first screen.
- **Suggested fix:** Skip the refresh probe (or treat 401 as an expected non-error) when there's no session; de-duplicate the call.

### AI-VAL-026 — A "dirty" form closes on Escape with no discard confirmation
- **Severity:** Low · **Category:** UX · **Launch:** Nice to have · **Confidence:** Medium
- **Module / route:** Account modal (observed with the false-dirty state of AI-VAL-005)
- **Actual:** With "You have unsaved changes" showing, pressing Escape closed the dialog immediately, no "discard changes?" guard. Harmless while the dirty state is false (AI-VAL-005), but would silently drop real edits.
- **Suggested fix:** Guard close/Escape when genuinely dirty (confirm discard). **Verify** with real edits.

---

## NIT

### AI-VAL-027 — New template shows "All changes saved" before it has ever been saved
- **Severity:** Nit · **Category:** Copy · **Confidence:** High
- Template editor (`…/templates/new`) header reads "All changes saved" while the styles panel reads "Last saved: Not saved yet". Editing correctly flips to "Unsaved changes / Save changes". Only the pristine wording misleads.

### AI-VAL-028 — "1 specific events" (missing singular)
- **Severity:** Nit · **Category:** Copy · **Confidence:** High
- Members list event-access cell shows "1 specific events". Should pluralize ("1 specific event").

### AI-VAL-029 — Create-partner drawer footer shows a stray "Save changes" label in create mode
- **Severity:** Nit · **Category:** Copy · **Confidence:** Medium
- The create drawer footer renders a "Save changes" label alongside the Cancel / Create partner buttons (looks like a shared dirty-indicator leaking into create mode).

### AI-VAL-030 — Manually created attendee is saved as "Approved" despite the form's "Draft" chip
- **Severity:** Nit · **Category:** Data / Copy (observation) · **Confidence:** High
- The create form badges the record "Draft"; on save the attendee is immediately "Approved" (no pending review for admin-created). Likely intentional — flagging for product confirmation and label consistency.

### AI-VAL-031 — Marketing hero mockup renders a garbled/overlapping "GUESTLIST" column header
- **Severity:** Nit · **Category:** UI · **Confidence:** Low (verify)
- Marketing web (`:3400`) hero product mockup shows the "GUESTLIST" header as overlapping glyphs. Possibly a mid-animation text-scramble caught by the screenshot rather than a static bug.
- **Evidence:** `screenshots/21-web-marketing.png`.

### AI-VAL-032 — Destructive confirmation uses `role="dialog"` instead of `role="alertdialog"`
- **Severity:** Nit · **Category:** Accessibility · **Confidence:** Medium
- The "Deactivate workspace?" confirmation (type-to-confirm) is a `role="dialog"`. Destructive confirmations should be `alertdialog` for assertive announcement.

---

## Verified non-issue (not counted)

- **Login credential prefill is dev-only.** The login form pre-fills `admin@runsheet.events` / `Password123!`, which initially looked like a leak. Source confirms it is gated: `defaultValues: import.meta.env.DEV ? {…seed creds…} : { email: "", password: "" }` (`apps/dashboard/src/modules/auth/components/login-form.tsx:40`). Production builds ship empty fields. No action needed.

## Positive observations (see `module-review.md` for detail)

- Strong RBAC & self-protection: last-owner role control disabled, no self-remove, "Leave workspace" gated on a second Owner, contextual event-access UI per role.
- Type-to-confirm on workspace deactivation; soft-delete (Archive) for partners/events with restore language.
- Template "Preview as attendee" resolves all variables against real attendee data; modal Escape restores focus to its trigger.
- External attendee app has clean, branded states (not-published / link-unavailable / root).
- Solid responsive behaviour (table→cards, sticky footer CTA, nav drawer, zero horizontal overflow).
- Visible `:focus-visible` rings and logical keyboard tab order; secure external links (`rel="noopener noreferrer"`).
- Rich, real-time Activity feed and per-attendee audit history.
