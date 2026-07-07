# Runsheet — AI Browser Validation

Full browser-based QA validation of the Runsheet application, performed as a senior
product-QA / UX / frontend review. All defects are reproduced from **actual browser
behaviour** (Playwright/Chromium), with source consulted only to confirm expected
behaviour.

## Environment

| Item | Value |
| --- | --- |
| Date | 2026-07-07, ~12:07–12:40 CEST |
| Branch / commit | `main` @ `1cae2b6b` |
| Dashboard | http://localhost:3300 |
| API | http://localhost:3000 (`/health` ok) |
| External app | http://localhost:3401 |
| Marketing web | http://localhost:3400 |
| Database | Docker `postgres:18` (user-provided), **seeded** |
| Auth | `admin@runsheet.events` / `Password123!` (seeded Owner) |
| Tooling | Playwright (Chromium) via MCP |
| Viewports | Desktop 1440×900, Mobile 390×844 |
| Seeded data | Yes — 3 events (one with 70 attendees), 5 members + 1 pending invite, 6 partners |

## Findings by severity

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 2 |
| Medium | 10 |
| Low | 14 |
| Nit | 6 |
| **Total** | **32** |

**No launch blockers.** All data writes persist correctly; there is no crash,
data loss, or security breach at the tested access level. The two High items are
"looks broken" reactivity/placeholder issues that should be fixed before launch.

## Modules covered

Login · Events (list/search/filters/sort/empty/create) · Event detail shell ·
Event **Overview** · Attendees (list/create/detail/filters/search/**Approve**) ·
Templates (create/save/**preview**) · Check-in · Event Settings · Members
(list/**invite**/inspector/RBAC) · Partners (list/create/detail/archive) ·
Workspace Settings (**danger zone**) · Activity · Account/user menu · Responsive
(390px) · External attendee app (3 states) · Marketing web · Keyboard a11y.

_Not covered:_ register/forgot/reset/verify/invite-accept end-to-end, Google OAuth,
billing/Stripe, executing destructive actions, workspace switching, bulk actions
(none found), large-scale performance, cross-browser, dark mode. See
[`validation-plan.md`](./validation-plan.md#skipped--not-deeply-covered-and-why).

## Top 10 issues

| # | ID | Sev | Issue |
| --- | --- | --- | --- |
| 1 | [AI-VAL-002](./findings.md#ai-val-002--approvedecline-succeeds-on-the-server-but-the-attendee-ui-never-updates-no-feedback) | High | Approve/Decline succeeds server-side but the attendee UI never updates (no toast) — looks broken |
| 2 | [AI-VAL-001](./findings.md#ai-val-001--event-overview-is-an-unimplemented-placeholder-for-every-event) | High | Event **Overview** is an unimplemented placeholder ("will appear here in a later task") for every event |
| 3 | [AI-VAL-003](./findings.md#ai-val-003--listscounts-are-not-reactively-invalidated-after-mutations-inconsistent-across-modules) | Med | Lists/counts stale after create (attendee sidebar, partners list) — inconsistent vs Members |
| 4 | [AI-VAL-004](./findings.md#ai-val-004--check-in-page-emits-react-duplicate-key-errors-escalating-on-interaction) | Med | Check-in emits escalating React "duplicate key" errors |
| 5 | [AI-VAL-006](./findings.md#ai-val-006--invite-dialog-defaults-the-workspace-role-to-owner) | Med | Invite dialog defaults the workspace role to **Owner** (privilege footgun) |
| 6 | [AI-VAL-005](./findings.md#ai-val-005--account--profile-opens-already-dirty-with-no-user-edits) | Med | Account/Profile opens already "dirty" with no edits |
| 7 | [AI-VAL-007](./findings.md#ai-val-007--malformed-invite-email-fails-silently-no-error-no-submit) | Med | Malformed invite email fails silently (no error, no submit) |
| 8 | [AI-VAL-008](./findings.md#ai-val-008--partner-website-accepts-an-invalid-url-with-no-validation) | Med | Partner "Website" accepts an invalid URL (`notaurl`) unvalidated |
| 9 | [AI-VAL-009](./findings.md#ai-val-009--delete-event-is-actually-a-soft-hide-mislabeled-and-overlapping-archive) | Med | "Delete event" is a soft-hide, mislabeled and overlapping "Archive" |
| 10 | [AI-VAL-010](./findings.md#ai-val-010--events-list-attendees-column-is-always--never-populated) | Med | Events list "Attendees" column always "—" even for the 70-attendee event |

## What's strong (don't regress)

RBAC & self-protection (last-owner disabled, no self-remove, leave-gated) ·
type-to-confirm on deactivation · soft-delete with restore language · template
"Preview as attendee" with full variable resolution · modal focus-return on Escape ·
external app's branded error/empty states · solid responsive behaviour (no
horizontal overflow) · visible focus rings & logical tab order · secure external
links · rich real-time Activity feed & per-attendee audit history.

## Report files

- [`validation-plan.md`](./validation-plan.md) — scope, method, environment, route checklist, skipped areas.
- [`findings.md`](./findings.md) — all 32 findings with full reproduction detail (master list).
- [`module-review.md`](./module-review.md) — per-module: works / issues / next steps.
- [`ux-review.md`](./ux-review.md) — navigation, forms, tables, dialogs, empty/loading/error states, copy, consistency, responsive.
- [`functional-review.md`](./functional-review.md) — broken flows, validation, persistence, network, console, permissions.
- [`accessibility-review.md`](./accessibility-review.md) — keyboard, focus, labels, ARIA, contrast.
- [`recommendations.md`](./recommendations.md) — prioritized plan (blockers / pre-launch / next / quick wins / deeper).
- [`screenshots/`](./screenshots/) — 22 evidence screenshots referenced throughout.

## Limitations

- **Single account / role.** Testing used the seeded **Owner**; cross-role permission *enforcement* and backend authorization were not independently exercised (UI-level guards were verified). Multi-user/role and invite-acceptance flows are unverified.
- **No emails/OAuth/billing executed.** `MAIL_PROVIDER=capture` + `@example.com` addresses; no real email/OAuth/payment actions taken. Destructive actions were inspected (confirmation UX) but **not executed** against seeded data.
- **Dev build.** Behaviour reflects `import.meta.env.DEV`; e.g. the login credential prefill is dev-only (verified in source) and is **not** a production issue.
- **Coverage gaps** listed above (register/reset flows, dark mode, cross-browser, scale, sorting-order correctness, rendered external briefing).
- **Test artifacts left in the dev DB:** AI Validation Test Event/Attendee/Template/Partner, one Viewer invite, and seeded attendee CRW-6 left Approved. Reseed (`pnpm db:seed` on a reset DB) to clear.
- Findings marked *verify*/*speculative* (AI-VAL-022, 023, 026, 031) need one more confirmation pass.
