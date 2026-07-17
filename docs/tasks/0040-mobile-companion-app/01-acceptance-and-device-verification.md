# 0040 — Acceptance and device verification

Acceptance artifact for `docs/specs/0040-mobile-companion-app.md`. Two halves:
what is verified on a development host, and the device runtime matrix that still
needs a person driving a simulator or device.

## Host-verified (2026-07-17, branch `feature/mobile`)

Re-run from scratch on an Xcode-equipped host; supersedes the 2026-07-16 table.

| Gate | Result |
| --- | --- |
| Mobile Vitest (real SQLite migrations) | 392 passed / 46 files |
| API integration (per-worker DBs) | 759 passed / 79 files, 0 skipped |
| Database integration | 112 passed / 19 files |
| Typecheck api / mobile / dashboard | clean |
| `pnpm check` (Biome incl. assist) | clean — **was failing**: 6 files had unsorted imports (`pnpm lint` does not run the assist rules that CI's `pnpm check` does) |
| Codegen drift | clean — **was failing**: `apps/dashboard/graphql-env.d.ts` predated `Workspace.eventCount` |
| `pnpm knip` / `ai:check` / `db:check` / `lint:promises` | clean |
| `pnpm verify:fast` | clean (39/39 tasks) |
| Type coverage (mobile) | 99.87% (threshold 99) |
| Expo Doctor | **19/20** — 5 Expo packages are patch-behind upstream (`expo` 57.0.6 vs `~57.0.7`, etc.). Not a code regression; SDK 57 moved since 2026-07-16. Fix with `npx expo install --check` before merge. |
| Mobile perf benchmark | list/search p95 11.8 ms (budget 50), page merge p95 22.0 ms (budget 250) |
| Maestro (iPhone 17 Pro sim, iOS 26.0) | smoke, account-nav, detail-checkin, filters, empty-states, workspace-select, create-form, item-detail — 8/8 |
| Maestro (iPad Pro 11" M5 sim) | auth (real sign-in), split-view — 2/2 |
| Design parity captures | 33/33 references have an `.actual.png`, but **most predate 22 source files** changed after the last refresh (`8816c008`), including the shared `sheet`/`search-field`/`list-row`/`screen` primitives. `ios-attendees-overview` and `ios-event-date-selector` re-captured and reviewed 2026-07-17; **the rest still need a refresh pass** (`apps/mobile/README.md` § Design parity). |

Not run: the device runtime matrix below, and Android (never once exercised on
this branch). Product CI is `workflow_dispatch:`-only (`.github/workflows/ci.yml`),
so none of these gates run automatically on push or PR.

Parity work landed by this pass (see git history for detail):

- Server: issued-copy lock on `removeAssignedItem`; `clientOperationId` on
  `revokeAssignedItems`/`restoreAssignedItems`.
- Mobile: `ITEM_REVOKE` outbox operation end-to-end; revoke-based quantity
  decrease with `quantityFloor` (issued always; approved without
  `item.approve`); "check in anyway" for non-attended same-event dates with
  union date rows; sync-issue failure labels for every operation type;
  date-qualified related-attendee check-in chips; list-row item-progress and
  remark-count indicators.

## Device runtime matrix (to execute on an Xcode/Android-equipped machine)

Run the Maestro flows in `apps/mobile/.maestro/` first (smoke, create-form,
detail-checkin, filters, account-nav), then the manual matrix below. The new
behaviors (quantity decrease, check in anyway) are deliberately NOT encoded as
Maestro yet — flows are position-based and must be authored against a live
simulator; add them while executing this matrix.

Steps (run against a seeded event; reset between blocks):

1. Search an attendee by name, email, and display id.
2. Open an approved attendee.
3. Check in for the active date; verify "Checked in by {name}" + timestamp.
4. Undo the check-in.
5. Open a pending attendee.
6. Approve attendee only (caption "Approves the attendee only…").
7. Reset; approve attendee plus pending items (caption "Also approves N…").
8. Decline an attendee; verify approved/issued items untouched.
9. Add a normal item from the Add sheet.
10. Add an "extra item" as an approver; verify it lands approved.
11. Increase quantity past a declined/revoked unit; verify reactivation
    (same unit id server-side, oldest first).
12. Decrease quantity; verify revoke oldest-unissued (dashboard shows the
    rows under its Revoked filter), floor at issued count, and the
    approved-locked copy for an operator without `item.approve`.
13. Approve part of a pending request.
14. Decline part of a pending request.
15. Issue one unit.
16. Issue several via the stepper.
17. Issue all (multi-group bulk).
18. Approve & issue (single tap on a pending group).
19. Undo issuing.
20. Open a related attendee from the related section.
21. Navigate back with the back gesture.
22. Read a remark (author + timestamp).
23. Add a remark; edit it; verify replay-safe create after force-close.
24. Airplane mode: repeat 3–4, 6, 9, 12, 15 offline — every row flips
    instantly, orange cloud only while offline.
25. Force-close the app offline.
26. Relaunch offline — all local state intact.
27. Restore connectivity — queue drains, no duplicates (check server
    activity log has exactly one entry per action).
28. Verify convergence against the dashboard check-in page.
29. Pull to refresh.
30. Check in anyway: approved attendee, non-attended date via "Check in for
    another date…" — confirm warning copy, row appears ("Not on this date"),
    visible on the dashboard, undoable from mobile.

31. Assigned-item detail sheet: tap an item row — steppers respect the
    quantity floor and acknowledged-issue ceiling; Approve & issue /
    Approve only / Decline on a pending group; Remove assignment blocked
    (with copy) while units are issued; the remove confirm freezes the
    steppers to plain values. Repeat the quantity edits offline.
32. Add-item sheet: stage quantities on one date, switch the ASSIGNING FOR
    menu, stage more — per-date counts in the menu, per-scope footer lines,
    one Add commits everything; event-wide items keep their own Full event
    line.
33. Conflict review: field rows show the amber "Changed elsewhere · Review"
    line (banner only for identity fields); the resolve sheet shows Online
    value above On this device with Use online value / Keep my change.
34. iPad split view: roster (40%) + detail side by side in portrait and
    landscape; selecting keeps the roster; rotation narrow↔wide hands the
    open detail between the pushed route and the pane; deep links land in
    the pane on expanded widths.

Dimensions: one-date event · multi-date event · no-dates event; no items ·
pending items · issued items; related attendees present; remarks present;
restricted role (no `item.approve`, no `checkin.undo`); light + dark;
portrait + landscape (sheets and steppers). iOS (iPhone + iPad) and
Android.

## Remaining outside this artifact

- Product owner: reconcile `docs/product/mvp.md` with the native/offline
  scope (tracked in Linear, team RUN).
- `mutation_receipts` pruning — backend follow-up (see
  `docs/architecture/mobile-app.md` known limitations).
