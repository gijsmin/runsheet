# 0040 — Mobile companion app (attendee management & check-in)

Status: in review

This file describes the current branch implementation, not an approved or
shipped product commitment. Review is blocked on the decisions listed under
Open Questions.

## Goal

A native operational companion to the dashboard for event-floor staff:
reliable attendee lookup, creation, editing, and check-in that keeps working
under slow, intermittent, or absent network. Not a dashboard port — a
focused, local-first tool.

## Product and domain docs consulted

- `docs/product/mvp.md` — currently lists native mobile and offline check-in as
  out of scope; owner reconciliation is required.
- `docs/domains/attendees.md` and `docs/domains/check-in.md` — attendee and
  check-in lifecycle/permission rules.
- `docs/domains/items.md` — assigned-item lifecycle and quantity
  reconciliation. Mobile implements its decrease rule (revoke oldest-unissued
  approved units, issued-count floor) via the same client composition the
  dashboard performs; the doc was amended to describe per-mutation atomicity
  plus client composition rather than a single server-side operation.
- `docs/domains/activity.md` — activity naming and metadata safety.
- `docs/architecture/mobile-app.md` — implementation architecture and native
  acceptance checklist.

## Current branch implementation

- Expo app `apps/mobile` (`@runsheet/mobile`), managed workflow + dev
  builds, Expo Router, monorepo-integrated (turbo/biome/knip/vitest).
- Native token authentication added to the API
  (`/auth/mobile/login|refresh|logout`, bearer parsing in the shared auth
  chokepoint) with the browser cookie flow unchanged; credentials in
  SecureStore; offline-authenticated launches.
- Backend sync contract: `attendees.version` bumped by every
  attendee-affecting mutation; event-scoped incremental change feed
  `mobileEventChanges` (keyset, tombstones); mutation idempotency via
  `clientOperationId` receipts; `expectedVersion` optimistic concurrency on
  updates.
- Local-first storage: drizzle/expo-sqlite schema with account/workspace/
  event scoping, durable FIFO outbox, field-baseline conflict handling with
  explicit keep-local/use-server resolution; SQLCipher with a device-only
  SecureStore key and confirmed recovery instead of silent deletion.
- Screens (single stack, no tab bar): login (grouped card, version
  footer) / forgot password with inline neutral success / reset password
  (deep link `runsheet://reset-password`), workspace selection +
  switching (event counts, offline rows, Access-removed rows, search,
  Log out), the attendee overview as root (FlashList from SQLite, offline
  search, filters with distinct search/filter/empty-event empty states,
  Working-offline callout, offline no-data shell, event selector, detail
  with per-date check-in + undo and "check in anyway" for non-attended
  same-event dates behind an explicit warning sheet, per-section empty
  states incl. a visible no-item-permission placeholder, create, edit),
  and Account pushed from the header (identity, appearance
  System/Light/Dark, offline-data, event, workspace, and theme bottom sheets; guarded logout).
- Event-floor workflow on attendee detail (dashboard check-in parity,
  detail order Check-in → Items → Remarks → Related → Custom fields →
  Contact): attendee approve/decline with the dashboard's combined
  `includeItems` scope (explicit caption, decline confirm); the full item
  workflow — catalog-gated Add sheet ("extra item" = the plain assign, as on
  the dashboard), reactivation-aware quantity with revoke-based decrease
  (`ITEM_REVOKE`, oldest-unissued first, issued floor, `item.approve` — the
  dashboard's approved-quantity rule), per-group approve/decline
  (suppressed while the attendee decision owns review), issue/undo with
  stepper, Approve & issue, Issue all; remarks (view/compose/edit,
  `attendee.remarks.*`, replay-safe create via clientOperationId); read-only
  related attendees with navigation. All offline-first through the outbox
  (`ITEM_*`, `ATTENDEE_APPROVE/DECLINE`, `REMARK_*` operation types), with
  discard rollback and quiet-sync UX (orange cloud only when delivery is
  blocked).
- Persisted-operations manifest merge so mobile documents execute in
  production.
- Resumable full-snapshot generations, scoped dispatch, page-batched pull
  reconciliation, revocation eviction, validated persisted/transport data,
  and deterministic 5,000-attendee performance regression tests.
- Privacy-scrubbed, environment-gated Sentry instrumentation for bootstrap,
  sync, page merge, and list load.

## Non-goals (this release)

- Remark deletion, related-attendee editing, event/item/guestlist/custom-field
  configuration, activity administration, bulk attendee tools, reports.
- Universal links / dashboard "Open in Runsheet" reset hand-off.
- OS background sync guarantees; SSE-driven refetch.
- Biometric app lock (session boundary structured to allow it later).
- Screenshot blocking, OTA updates, receipt pruning, native E2E coverage beyond
  the current Maestro flows, and native-runtime validation on the implementation
  host.

## Key decisions

- SQLite is the screen source of truth; GraphQL is transport. No client
  GraphQL cache persistence as storage.
- Server-side idempotency receipts instead of client-only dedupe — ambiguous
  creates are retried safely, no duplicate attendees.
- Version-anchored field baselines instead of a CRDT; rebase on disjoint
  changes so concurrent check-ins never fail queued edits.
- `@expo/ui`/RN primitives behind Runsheet-owned wrappers; design tokens
  ported from `packages/ui` values (dark is its own palette).

Details: `docs/architecture/mobile-app.md`.

## Test and rollout state

Static checks, local SQLite suites, API unit suites, Expo export, Expo Doctor,
and the host-side 5,000-row benchmark are automated. DB-backed integration tests
require `TEST_DATABASE_URL`. Native release validation remains the external
handoff checklist in `docs/architecture/mobile-app.md`; no shipped/native-runtime
claim is made until that evidence exists.

## Open Questions

- **Blocked on product owner:** amend `docs/product/mvp.md` to include this
  native/offline surface, or defer/remove the branch scope.
- **Resolved (item-domain decision):** mobile mirrors the dashboard's
  composition — decrease revokes oldest-unissued approved units
  (`ITEM_REVOKE`, `item.approve`) with the issued-count floor;
  `removeAssignedItem` gained the server-side issued guard; revoke/restore
  accept `clientOperationId`. `docs/domains/items.md` was amended to describe
  per-mutation atomicity plus client composition (invariants unchanged). A
  single server-atomic reconcile mutation remains a possible later refactor,
  not a parity gap.
- **Blocked on device evidence:** execute the runtime matrix in
  `docs/tasks/0040-mobile-companion-app/01-acceptance-and-device-verification.md`
  on an Xcode/Android-equipped machine (host-side gates are recorded there
  and green).

## Divergences by design (vs the dashboard check-in surface)

- Approve → check-in is two explicit taps with a scope caption, not the
  dashboard's silent attendee-only "Approve & check in" (approval instantly
  unlocks check-in locally, so no round trip separates the taps).
- No "active operational date": every attended (or checked-in) date renders
  its own row with its own action; "check in anyway" offers the remaining
  same-event dates behind a warning sheet.
- No revoked-rows list: an optimistic revoke drops the row's count (revoked
  units stay reactivation candidates), where the dashboard shows revoked
  chips on its queue surface.
- The dashboard's in-memory session activity strip is not replicated; the
  persisted activity log remains a dashboard surface (`attendee.activity.view`).
- Remark deletion and related-attendee editing stay dashboard workflows.
