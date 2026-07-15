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
- `docs/domains/items.md` — assigned-item lifecycle and atomic quantity
  reconciliation. The current client-side quantity flow does not yet implement
  its canonical decrease rule.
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
- Screens: login / forgot / reset password (deep link
  `runsheet://reset-password`), workspace selection + switching, attendee
  tab (FlashList from SQLite, offline search, filters, event selector,
  detail with per-date check-in + undo, create, edit), account tab
  (identity, appearance System/Light/Dark, sync screen, guarded logout).
- Event-floor workflow on attendee detail (dashboard check-in parity,
  detail order Check-in → Items → Remarks → Related → Custom fields →
  Contact): attendee approve/decline with the dashboard's combined
  `includeItems` scope (explicit caption, decline confirm); the full item
  workflow — catalog-gated Add sheet ("extra item" = the plain assign, as on
  the dashboard), reactivation-aware quantity, per-group approve/decline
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
- **Blocked on item-domain decision:** implement the canonical server-atomic
  approved-quantity reconciliation from `docs/domains/items.md`, or explicitly
  amend that domain rule. Client-side remove-newest behavior cannot be called
  dashboard parity while the conflict remains.
- **Blocked on acceptance ownership:** create the required `docs/tasks/0040-*`
  acceptance artifact and assign the native iOS/Android handoff evidence.
