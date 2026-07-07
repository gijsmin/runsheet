# Runsheet — Per-Module Review

Module-by-module notes from the 2026-07-07 validation. Finding IDs (AI-VAL-NNN)
link to [`findings.md`](./findings.md).

---

## Authentication / Login
**What works:** Clean, centered login with email/password, Google SSO button, Forgot-password + Create-account links, footer (Privacy/Terms/Security). Sign-in with seeded owner works and routes to `/runsheet/events`. Dev-only credential prefill is correctly gated to `import.meta.env.DEV` (verified in source).
**Issues:** Two `401 /auth/refresh` console errors on the pre-auth page (AI-VAL-025).
**Missing states:** Register/forgot/reset/verify/invite-accept not exercised (would need tokens/emails).
**Next:** De-noise the refresh probe; smoke-test the register + invite-accept happy paths before launch.

## Workspace dashboard / Events list
**What works:** Good default landing. Search with URL persistence (`?search=`), status tabs with live counts (All/Draft/Upcoming/Active/Past/Archived), sortable Date/Updated headers, excellent empty-search state ("No events found" + Clear search + Reset filters). Table→card transform on mobile.
**Issues:** "Attendees" column always "—" even for the 70-attendee event (AI-VAL-010). Mixed relative/absolute "Updated" times (AI-VAL-018).
**Next:** Wire the attendee count or drop the column.

## Create event
**What works:** Strong progressive-requirement UX — Event basics, Dates (Show day/Load-in/Load-out/Rehearsal/Other), Guestlists (Guests/Crew/Artists/Press/Custom), optional Items. Dynamic footer hint ("Add a name, one Show day, and one guestlist") and a disabled submit that enables to "Ready to create" once satisfied. Sensible timezone default. Created successfully → slugged URL. Mobile: sticky footer CTA.
**Issues:** "Copy from existing"/"Copy from event" disabled despite existing events (unconfirmed whether intentional).
**Next:** Confirm the copy affordances.

## Event detail shell + Overview
**What works:** Event-scoped sidebar (Switch event, Overview, Attendees + per-guestlist children with counts, Templates, Check-in, Settings), breadcrumbs.
**Issues:** **Overview is an unimplemented placeholder** for every event with dev copy "will appear here in a later task" (AI-VAL-001). Sidebar attendee/guest counts go stale after creating an attendee (AI-VAL-003).
**Next:** Build or redirect Overview before launch.

## Attendees — list, filters, search
**What works:** Rich list grouped by status (Pending/Approved/Declined) with per-group quick-add, per-row ID/status/avatar/guestlist/assigned-items/date, header count, search (`?search=`) + Filter menu (status + guestlist radios) with active-filter chips, "Filter N" badge, Clear, and good no-results state.
**Issues:** Status-filter leaves sibling group counts unfiltered (AI-VAL-012); empty card + empty groups render together (AI-VAL-019); no bulk actions and a misleading mobile checkbox-square (AI-VAL-024); no visible pagination at 70 (AI-VAL-023, speculative).
**Next:** Fix group-count-vs-filter; decide on bulk actions.

## Create attendee
**What works:** Guestlist selector, Identity (Name required, Email optional), Assigned items, Related attendees, Internal note, live "Draft summary". Email is validated on submit ("Enter a valid email address."). Created → human ID `GUE-1`.
**Issues:** Draft summary says "Ready to create / No issues" while the email is invalid (AI-VAL-011); raw guestlist UUID leaked in a combobox input (AI-VAL-013); saves as Approved despite "Draft" chip (AI-VAL-030).

## Attendee detail
**What works:** Excellent record page — inline-editable name/email/company/role/custom fields, assigned-items table with quantity steppers and per-item actions, tabs (Overview/Remarks/History), Record summary, Related attendees, full audit History, "Open briefing page" action. Remarks surface operational needs.
**Issues:** **Approve/Decline doesn't update the UI though it succeeds server-side** (AI-VAL-002); headings glue their counts ("Assigned items3") (AI-VAL-015); a vague "Recorded activity" history entry (AI-VAL-017).
**Next:** Fix the approve reactivity + toast — highest-impact attendee fix.

## Templates
**What works:** Clean empty state (Attendee email / Briefing page creators), block-based briefing editor with auto-filled Event header + Attendee-details variables, right-hand styles panel (colors, card radius), Save flow (`/new` → `/:id`), and a strong **"Preview as attendee"** that resolves every variable against a real attendee. Modal Escape restores focus to trigger.
**Issues:** Pristine "All changes saved" wording (AI-VAL-027); briefing "PARTNER" label = guestlist (AI-VAL-021). Import + assignment flows not deeply tested.
**Next:** Exercise template Assignments + publish so a briefing actually renders in the external app.

## Check-in
**What works:** Purpose-built 3-pane console — search/scan queue with "0/1 checked in" progress, per-item "Approve & issue" / "Approve & issue all available", Add extra item, attendee info, related attendees, and remarks surfaced at the door. Search persists to `?q=`.
**Issues:** **React duplicate-key errors** on load/search/select (AI-VAL-004) — only page in the app with them.
**Next:** Fix the keys before this is used live.

## Members + RBAC
**What works:** Members table (role, event access, status, pending invites), filters (Role/Status/Event access), Invite dialog with 6 roles (Owner/Admin/Event Creator/Guestlist Manager/Check-in Staff/Viewer) and role-adaptive event-access UI, per-member inspector (role/title/event grants/remove). **Strong safety:** own Owner role disabled + no self-remove; list refreshes after invite.
**Issues:** Invite defaults to Owner (AI-VAL-006); malformed-email invite fails silently (AI-VAL-007); "1 specific events" (AI-VAL-028); pending-invite triple-email a11y (AI-VAL-020); combobox UUID leaks (AI-VAL-013).

## Partners
**What works:** Partners table (type, primary contact, contacts count, website, status, last updated, row actions), status tabs (Active/Archived/All) + Type filter, secure external links (`rel="noopener noreferrer"`), create drawer (Name/Type/Website/Email domain/Phone/Notes) with required-name validation, read-only detail with Details/Contacts/Activity tabs and a reversible **Archive** (soft-delete).
**Issues:** Website accepts invalid `notaurl` (AI-VAL-008); list stale after create (AI-VAL-003); read view shows placeholders as values (AI-VAL-016); stray "Save changes" footer label (AI-VAL-029).

## Workspace Settings
**What works:** Identity (logo upload, name, URL slug), Time & region (timezone/locale/start-of-week with "uses default" hints), and a well-guarded Danger zone: **Leave workspace disabled until another Owner exists**, **Deactivate = type-to-confirm** ("Type Runsheet to confirm") with restore language, Transfer ownership.
**Issues:** Native "Choose File" input surfaced beside the styled logo button (minor); destructive confirm is `dialog` not `alertdialog` (AI-VAL-032). No explicit Save button seen for identity/region (auto-save assumed, not verified).

## Activity
**What works:** Real-time workspace feed (my just-made partner/invite appeared), actor links to member inspector, Today/Earlier date grouping, filters (Activity type/Actor/Date range), **"Include event activity"** toggle persisted to `?events="1"` (surfaces approvals/creates), and invite status "Email sent · pending acceptance".
**Issues:** Generic "Recorded activity" entries (AI-VAL-017); date-format inconsistency (AI-VAL-018).

## Account / user menu
**What works:** User menu (Account / Sign out); Account modal with Profile (avatar upload w/ constraints, name char-limits, email "Verified" + reverification note, language, timezone), plus Password/Sessions/Google account/Notifications tabs.
**Issues:** Profile opens already "dirty" with no edits (AI-VAL-005); Escape closes a dirty form without a discard prompt (AI-VAL-026).

## External attendee app (`:3401`)
**What works:** Clean, branded, mobile-first states — unpublished template → "NOT PUBLISHED / check back later"; invalid key → "LINK UNAVAILABLE / contact the organiser" (key kept in URL by design); root → "Open your personal link". No overflow, no console errors.
**Next:** Publish a template + assign it so the *rendered* briefing path can be validated too.

## Marketing web (`:3400`)
**What works:** Polished pre-launch "Coming Soon" hero with a product mockup, "Get early access" CTAs, EN language switcher, audience chips; no console errors.
**Issues:** Hero mockup "GUESTLIST" header renders garbled — possibly a mid-animation artifact (AI-VAL-031, verify).
