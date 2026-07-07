# Runsheet — Validation Plan

Test plan followed for the browser-based QA validation of the Runsheet dashboard
and its public surfaces. Execution results and defects live in
[`findings.md`](./findings.md); this file records **scope, method, and coverage**.

## Environment

| Item | Value |
| --- | --- |
| Date/time | 2026-07-07, ~12:07–12:40 CEST |
| Branch | `main` |
| Commit | `1cae2b6b` (`Squashed commit of the following:`) |
| Dashboard | http://localhost:3300 (Vite dev, `@runsheet/dashboard`) |
| API | http://localhost:3000 (`/health` → `{"status":"ok"}`) |
| External app | http://localhost:3401 (`@runsheet/external`) |
| Marketing web | http://localhost:3400 (`@runsheet/web`) |
| Database | Docker `postgres:18` (user-provided), seeded |
| Auth | Email/password login, seeded `admin@runsheet.events` / `Password123!` (Owner) |
| Browser/tool | Playwright (Chromium) via MCP |
| Viewports | Desktop 1440×900 (baseline), Mobile 390×844 |
| Seed data | Yes — 3 seeded events (one with 70 attendees across 5 guestlists), 5 members + 1 pending invite, 6 partners |

The user started the Docker Postgres and the monorepo (`pnpm dev`); this agent
only drove the browser. A locally-started Homebrew Postgres was stopped and
removed at the user's request before testing.

## Scope

In scope (dashboard, unless noted):

- Authentication (login page; register/forgot/reset/verify/invite routes exist but were not exercised end-to-end)
- Events: list, search, status tabs, sort headers, empty state, create flow, event detail shell
- Event Overview, Attendees (list/create/detail/filters/status transitions), Templates, Check-in, Event Settings
- Attendees: create (validation), detail (edit affordances, assigned items, remarks, history, related), status filters, search, Approve workflow
- Templates: briefing-page create, save, "Preview as attendee", styles panel
- Members: list, filters, Invite (validation + RBAC roles + event-access), member inspector, self/last-owner protection
- Partners: list, status/type filters, external links, create (validation), detail (read view), archive affordance
- Workspace Settings: identity, time & region, danger zone (transfer/leave/deactivate)
- Activity: feed, actor links, event-activity toggle, URL state
- Account (profile modal) + user menu
- Responsive behavior at 390×844
- External attendee app (`/b/:accessKey`): valid-unpublished, invalid-key, root states
- Marketing web home
- Accessibility basics: keyboard tab order, focus visibility, `:focus-visible`, dialog focus/Escape, accessible names, `aria-invalid`
- Console/network error monitoring throughout

## Assumptions

- Environment is local/dev → creating obviously-named test records is permitted.
- `MAIL_PROVIDER=capture` (from `.env.example`) → invite/approval emails are captured, not delivered; seeded attendee emails use `@example.com`. No real email risk.
- Reading source was used only to confirm expected behavior (e.g. login prefill gating), never as a substitute for observed browser behavior.

## Test data created (all clearly labelled, dev DB)

- Event: **AI Validation Test Event** (`/events/ai-validation-test-event`) — 1 Show day, 1 "Guests" guestlist.
- Attendee: **AI Validation Test Attendee** (GUE-1) in that event.
- Template: **AI Validation Test Template** (briefing page) in Riverside Live Sessions.
- Partner: **AI Validation Test Partner** (website intentionally set to invalid `notaurl` for validation testing).
- Pending invite: `ai-validation-invite@example.com` (Viewer).
- State change: seeded attendee **CRW-6 (Karla Kreiger)** was **Approved** (Pending → Approved) to exercise the status workflow. Left approved (valid dev state).

## Method (per module)

For each module: open from nav → observe loading/empty/populated states → exercise
primary action → test create/edit with valid, empty-required, and invalid input →
test cancel/back → verify persistence via reload → exercise table search/filter/sort
and their URL state → check console + network → check keyboard/focus/labels → note
copy/UX clarity → screenshot key states (saved under `./screenshots/`).

Destructive actions (delete/archive/deactivate/remove/transfer) were **opened to
inspect their confirmation UX and then cancelled** — none were executed against
seeded data.

## Route / module checklist

| # | Module | Route | Covered |
| --- | --- | --- | --- |
| 1 | Login | `/login` | ✅ |
| 2 | Events list | `/runsheet/events` | ✅ (search, tabs, empty, sort headers seen) |
| 3 | Create event | `/runsheet/events/new` | ✅ (full flow → created) |
| 4 | Event detail / Overview | `/runsheet/events/:slug` | ✅ (placeholder stub) |
| 5 | Attendees list | `…/attendees/all` (+ per-guestlist) | ✅ (populated + empty) |
| 6 | Create attendee | `…/attendees/all/new` | ✅ (validation + created) |
| 7 | Attendee detail | `…/attendees/all/:id` | ✅ (Approve workflow, items, remarks, history) |
| 8 | Attendee filters/search | `?status=` / `?search=` | ✅ |
| 9 | Templates | `…/templates` (+ `/new`, `/:id`) | ✅ (create/save/preview) |
| 10 | Check-in | `…/check-in` (+ `/:id`) | ✅ (search/scan console) |
| 11 | Event Settings | `…/settings` | ✅ (structure + danger zone) |
| 12 | Members | `/runsheet/members` (+ `/:id`) | ✅ (invite, inspector, RBAC) |
| 13 | Partners | `/runsheet/partners` (+ `/new`, `/:id`) | ✅ (create, detail, filters) |
| 14 | Workspace Settings | `/runsheet/settings` | ✅ (danger zone) |
| 15 | Activity | `/runsheet/activity` | ✅ (filters, toggle) |
| 16 | Account / user menu | `?account=profile` | ✅ |
| 17 | Responsive | 390×844 across 3–4 pages | ✅ |
| 18 | External app | `:3401/b/:key`, `/` | ✅ (3 states) |
| 19 | Marketing web | `:3400/` | ✅ (home) |
| 20 | Keyboard a11y | dashboard | ✅ (tab order, focus ring) |

## Skipped / not deeply covered (and why)

- **Register / forgot-password / reset-password / email-verify / invite-accept** flows — would send/consume tokens & emails; login via seeded owner was sufficient for the authenticated surface. Login page only was validated for the auth module.
- **Google OAuth** — external provider, not configured with real credentials in dev.
- **Billing / subscription / Stripe** — no billing UI surfaced in the workspace nav; destructive/irreversible billing actions are out of policy.
- **Actually executing** archive/delete/deactivate/transfer-ownership/remove-member — destructive on seeded data; confirmation UX inspected instead.
- **Workspace switcher dropdown** — only one workspace seeded; the trigger was observed but the switch flow was not meaningfully testable.
- **Multi-day date editing, timezone/locale changes, logo upload, password change, sessions revoke, notifications** — structure observed; deep edit flows deferred for time.
- **Bulk actions** — none found to exercise (see AI-VAL-024).
- **Sorting correctness** — sort header controls present on Events (Date/Updated) and Members; ordering was not rigorously asserted.
- **Load/performance at scale** — only seed volumes (≤70 attendees) available; large-list behavior is noted as speculative (AI-VAL-023).
- **Cross-browser** — Chromium only (Playwright).
