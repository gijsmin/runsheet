# @runsheet/mobile

Operational companion app for event-floor staff (check-in desks, entrances,
backstage, accreditation): attendee lookup, creation, editing, per-date
check-in, the full item workflow (assign, review, quantity, issue), remarks,
and related attendees — all of it working on poor or absent network. Expo
(managed workflow, dev builds) + Expo Router; SQLite is the on-device source
of truth, GraphQL is the sync transport.

Architecture details: [`docs/architecture/mobile-app.md`](../../docs/architecture/mobile-app.md).
Scope/spec: [`docs/specs/0040-mobile-companion-app.md`](../../docs/specs/0040-mobile-companion-app.md).

## Prerequisites

- Node ≥ 24, pnpm 11 (repo root `pnpm install`)
- Xcode (iOS) and/or Android Studio (Android) for development builds
- A running local API: `pnpm dev:api` (port 3000) with a migrated + seeded
  database (`pnpm db:migrate && pnpm db:seed`)

## Environment

| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_API_URL` | Base origin of the Runsheet API (no path). Inlined into the client bundle — never put secrets in `EXPO_PUBLIC_*`. |

Copy `.env.example` to `.env` to override. When unset in development the app
derives the API host from the Metro connection (`hostUri`), so a physical
device reaches the API on your machine without configuration — `localhost`
on the phone is never assumed to be your computer.

## Local development

The app uses native modules (SQLite, SecureStore), so Expo Go does not work —
build a development client once, then iterate with Metro:

```sh
pnpm --filter @runsheet/mobile ios       # build + run on iOS simulator/device
pnpm --filter @runsheet/mobile android   # build + run on Android
pnpm dev:mobile                          # start Metro for an installed dev build
```

EAS profiles (`eas.json`): `development` (dev client, internal),
`preview` (dev API), `production` (production API, auto-increment).

## Scripts

| Script | What it does |
|---|---|
| `dev` / `start` | Start Metro |
| `ios` / `android` | Compile + launch the development build |
| `typecheck` | `gql.tada check` + strict `tsc` |
| `lint` / `format` | Biome |
| `test` / `test:watch` | Vitest (pure logic + better-sqlite3-backed repository tests) |
| `codegen` | Regenerates `graphql-env.d.ts` + the mobile persisted-operations manifest |
| `db:generate` | drizzle-kit migration from `src/db/schema.ts` |
| `run doctor` | `expo-doctor` (note: `pnpm --filter @runsheet/mobile run doctor` — `run` is required because pnpm has a built-in `doctor`) |
| `build` / `export` | `expo export` for both platforms (CI bundling gate) |

End-to-end flows live in [`.maestro/`](.maestro/README.md) (Maestro; runs
against a booted simulator with a signed-in development build).

## GraphQL codegen

Operations are gql.tada documents under `src/features/*/graphql/`, wrapped
`graphql.persisted("Name", Doc)`. `pnpm --filter @runsheet/mobile codegen`
writes:

- `graphql-env.d.ts` (committed; introspection types from
  `apps/api/generated/schema.graphql`)
- `apps/api/src/core/graphql/persisted-operations.mobile.generated.json`
  (committed; merged with the dashboard manifest at API boot — production
  only executes allowlisted documents)

Root `pnpm codegen:check` gates drift on both. Never hand-edit generated
files.

## SQLite migrations

`src/db/schema.ts` → `pnpm --filter @runsheet/mobile db:generate` →
`src/db/migrations/*.sql` (inlined via babel, applied at boot by
`DbProvider`/`useMigrations`, behind the splash screen). Tests run the same
migrations on better-sqlite3. Never hand-edit migration files.

## Local-first data flow

```text
Screen → Runsheet UI wrapper → feature hook → local repository
      → SQLite transaction (+ outbox append) → sync coordinator
      → persisted GraphQL → API → Postgres
```

- Screens render exclusively from SQLite (`useLocalQuery` + scoped
  invalidation bus). Server responses become screen state only by being
  merged into SQLite.
- Every write is one transaction: validate → local rows → outbox operation.
  Kill the app after commit and nothing is lost.
- The outbox drains strictly FIFO per entity. Replay-sensitive writes carry a
  `clientOperationId`; the server receipt makes ambiguous retries exactly-once,
  including creation and reversible decisions. Restore and item removal use
  target-state semantics. Once an operation has been attempted its payload and
  key are immutable; later edits queue behind it.
- Sync triggers: login, workspace/event change, app foreground, connectivity
  restoration, pull-to-refresh, every outbox append, manual retry. Single
  flight per (workspace, event) with a trailing rerun; no background-OS sync
  is promised.
- Pull = draining the event-scoped change feed (`mobileEventChanges`,
  keyset over the server's complete version watermark): first drain is the
  full download, later drains are incremental; tombstones arrive as
  `deletedAt` nodes. The cursor persists per page, so interrupted downloads
  resume. Event pulls pause behind active local creates until their
  idempotent replay supplies the server id, preventing duplicate local rows
  after an ambiguous response. Workspace event overviews drain every page
  before omitted cached events are removed.
- Conflicts: field-baseline comparison anchored on the attendee `version`.
  Server-moved untouched fields flow in; same-field changes surface as an
  explicit Keep-local / Use-server choice; a version bump that didn't touch
  local edits rebases the queued update instead of failing it.

## Design parity

`docs/designs/mobile/ios-*.png` (plus `ipad-attendees-split-view.png`) is
the visual source of truth. Captures of the built app are on-demand review
artifacts, not committed — `scripts/capture.sh <udid> <design-name>` writes
`docs/designs/mobile/implementation/<name>.actual.png` (gitignored) for a
side-by-side against the reference of the same name, then you diff by eye and
discard. The script applies the clean 9:41 status bar and names the file.
`xcrun simctl io` (which the script wraps) is required for sheet states,
which Maestro's `takeScreenshot` cannot see (`.maestro/README.md`). Hide
the dev-menu gear first:
`xcrun simctl spawn <udid> defaults write events.runsheet.mobile EXDevMenuShowFloatingActionButton -bool NO`.

Fixtures: `pnpm db:reset --force` seeds everything the captures need —
the populated "Northside Summer Festival", the empty "Harbor Nights
Launch" (empty-attendees), extra workspaces on `capture@runsheet.events`
(workspace selection, incl. an Access-removed membership), and
`viewer@runsheet.events` with check-in-staff on Northside (the
no-item-permission detail). Staged states:

- **Offline** (`ios-offline-launch-*`, `ios-offline-pending`): restart
  Metro with `EXPO_PUBLIC_FORCE_OFFLINE=1` — the dev-only seam in
  `src/lib/connectivity.ts`; killing the API only stages *poor
  connection*, not offline. Queue a check-in for the cloud rows.
- **Conflict** (`ios-conflict-*`): stop the API, edit a field locally,
  apply a competing server edit
  (`UPDATE attendees SET name=…, version=version+5, updated_at=now()`),
  restart the API and let sync run; open the flagged field's Review.
- Search/filter empties are driven live (`empty-states.yaml` covers
  search; the filter sheet is an RN-Modal window Maestro cannot target —
  stage its two filters by hand).

Intentional deviations from the reference PNGs: seed identities and
dates differ from the mock values (state parity is what's reviewed); the
offline no-data screen has no "< Events" back affordance (the overview is
the root — "Choose another event" is the way out); the login footer shows
the local version/channel; `ios-empty-assigned-items-no-items-for-date`
and `ios-empty-related-attendees` exist only as prose specs — the items
section lists assignments across all dates (a per-date empty cannot
occur), and the related section keeps a read-only "No related attendees"
row (mobile has no relation editing).

Surface model: neutral grouped background (`background` token), white inset
`Section` cards, the roster overview on a white canvas. The app is a single
stack: the attendee overview owns a persisted selected event date (header
date row, counts line, per-date check-in column), the person icon pushes
Account, and forms present as modal routes. On expanded iPad widths the
overview renders roster (40%) and detail side by side — selection stays
in-pane, `attendees/[attendeeId]` remains the deep-link/narrow route and
redirects into `?selected=` when the window is expanded. All
pickers/filters/confirmations share the `RunsheetSheet` bottom sheet
(`src/ui/sheet.tsx`, capped at 560pt on expanded widths); tapping an
assigned-item row opens the live item detail sheet, and the add-item sheet
stages per-(item, date) quantities behind one ASSIGNING FOR date menu. E2E
flows and their driver caveats are documented in `.maestro/README.md`.

## User-facing language

Mobile copy is written for event staff, not implementers. Every visible error
or unusual state should say what happened, whether existing work is safe, and
what the person can do next. Terms such as outbox, payload, database, server
version, and operation stay in logs and engineering docs. Destructive recovery
actions must explain what is removed and ask for confirmation.

## Known limitations

- A unit assigned offline is issuable only after its assign is acknowledged
  (issuing addresses server ids): "Saved on this device. Issue after it
  updates online."
- Quantity decrease removes unissued units (`item.assign`); the dashboard's
  revoke-based approved-quantity review stays a dashboard workflow.
- Remark deletion and related-attendee editing stay in the dashboard.
- Password-reset emails link to the dashboard origin; the app handles
  `runsheet://reset-password?token=…` — universal links (AASA / App Links)
  and a dashboard "Open in Runsheet" hand-off are follow-ups.
- Receipt pruning for `mutation_receipts` is a documented backend follow-up.
- The perf budget is verified only by `pnpm --filter @runsheet/mobile benchmark`
  (a synthetic 5,000-attendee dataset: list/search p95 50 ms, page merge p95
  250 ms); no on-device numbers are claimed in docs.
