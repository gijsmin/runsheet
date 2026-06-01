# 15. Tests and manual / design QA

Status: **not started**

## Spec Section

[0029 §Test Plan](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md).

## Goal

Cover every behavior in the spec Test Plan with backend unit + integration tests,
dashboard logic tests, and a manual/design-QA checklist.

## Dependencies

- 06, 07, 08 (backend), 10–14 (dashboard).

## Scope

### Backend unit (`*.test.ts`)
- Display-ID render + **parse** (split on last hyphen; **malformed IDs rejected**;
  **stale/changed prefix accepted** — match on number). Helpers live in
  `@runsheet/validation` and are imported by API/dashboard.
- Attendee-value validators per field type: required / null / empty / select /
  multi-select / checkbox / number / date / email / phone.
- Soft-delete-eligibility predicate.
- Assigned-item quantity → rows expansion.

### Backend integration (`*.integration.test.ts`)
- Create with required-field validation; `display_number` unique per event under
  concurrency (advisory lock); same number may recur in another event; never
  cross-workspace; default `approved` on internal create.
- Approve/decline transitions + **idempotency** (no duplicate activity).
- Custom-field values persist + validate; preserved across `changeAttendeeGuestlist`;
  hidden when the field is absent in the new guestlist; value for a field outside the
  current guestlist rejected; **guestlist move rejected when target required fields
  unsatisfied** (per Task 01 decision).
- Notes add/update/soft-delete; related add/remove (same-event + not-self + duplicate
  rejection).
- `assign-item` eligibility (item deleted / scope excludes attendees / guestlist not
  targeted / wrong-event date all rejected) + one-row-per-unit (`approved`);
  `remove-assigned-item` soft-deletes.
- **Soft-delete matrix:** created-only attendee **can** be deleted; an updated
  attendee **cannot**; an assigned-then-removed attendee **cannot** while assignment
  activity exists (directs to Decline); `restoreAttendee` clears `deleted_at` and
  **rejects on deleted/archived guestlist or event**.
- Permission enforcement per key + **per-field permissions** (`notes.view` /
  `related.view` / `event.activity.view` + `attendee.activity.view`); ownership
  chain (value → attendee → event → workspace); workspace/event isolation;
  archived-event mutations rejected.
- Direct lookup for soft-deleted attendees: authorized `attendee(id)` can hydrate
  restore/audit detail, while default `Event.attendees` excludes soft-deleted rows
  unless `includeDeleted: true`.
- Activity rows recorded with correct types and **no free-text/secret metadata**.
- **Negative SDL/input:** `source`, `order_id`/order linkage, and portal fields
  **cannot** be supplied through internal create/update.
- **Assert no `briefing_token_hash` column exists and no briefing/token output field
  is exposed.**
- **Assert assigned items expose no request/approval/revocation flow** — only
  `approved` create + soft-delete remove.
- **`groupCounts` facet counts:** computed server-side; respect event/guestlist/search/
  deleted/permissions; **exclude `status`** when grouping by status; row edges still
  respect `filter.status` when the row query includes it; a status with a `groupCounts`
  count but **no currently loaded rows** is handled; missing statuses are filled as `0`
  by the dashboard status-group config; grouped ordering (`status → display_number →
  id`) paginates deterministically (stable cursors across pages).

### Dashboard logic (`*.test.ts`, no JSX/render)
- Display-ID format + parse; filter/search state; permission-affordance helpers;
  value-form reducer; **status maps to only `pending`/`approved`/`declined`**;
  attendee/assigned-item activity type labels, icons, and formatting.
- **DataTable generic capabilities (`packages/ui`):** grouped-rows flattening (group +
  row render model); collapse/expand toggles child-row presence; virtual-item key
  stability (real ids, never array index); group-header a11y (keyboard toggle,
  `aria-expanded`, accessible label); attendees status-group order
  `pending → approved → declined`; virtualization + paginated load-more preserves
  scroll, collapsed groups, active row, and drawer state. This requires real
  package-level DataTable tests or Storybook interaction tests; the current no-op
  `@runsheet/ui` test script is not acceptable evidence.

### Storybook / component QA artifacts
- Add or update attendee stories for list, detail drawer, create form, edit form,
  empty, loading, error, access-limited, archived/read-only, mobile detail, and
  mobile filters. These stories are design-QA fixtures; they do not replace backend
  permission tests.

### Manual / design-QA checklist
- Desktop list; detail drawer + tabs; create/edit; approve/decline; guestlist move
  (values preserved/hidden); notes; related; internal assign/remove items (**no issue
  button present**); soft-delete blocked with history; access-limited state without
  `attendee.view`; archived/read-only; mobile detail; mobile filters; empty / loading
  / error / filtered-empty states. Verify related attendees appear in Overview and
  the Activity tab renders formatted `attendee.*` / `assigned_item.*` rows.

## Non-scope

- New product behavior; component render/e2e tests (heavy UI is manual + design QA
  per the dashboard testing convention).

## Implementation Notes

- Use the existing integration harness (`describeWithTestApp`, `postGraphQL`,
  `registerGraphQLUser`, `truncateAll`, seed helpers) and co-located unit tests.

## Likely Files / Modules

- `apps/api/src/modules/attendees/**/*.test.ts` + `*.integration.test.ts`.
- `packages/validation/src/attendees.test.ts`.
- `apps/dashboard/src/modules/attendees/**/*.test.ts`.
- `packages/ui/src/data-table/**/*.test.ts` (generic grouping/virtualization).

## Acceptance Criteria

- [ ] Every spec Test Plan bullet has unit, integration, dashboard-logic, Storybook,
      or manual/design-QA coverage.
- [ ] The negative SDL/input, no-briefing-token, and no-assigned-item-flow assertions
      pass.
- [ ] Soft-delete matrix, restore constraints, and per-field permission tests pass.
- [ ] Storybook/design QA fixtures exist for the attendee list, drawer, forms,
      empty/loading/error, access-limited, archived/read-only, and mobile states.
- [ ] DataTable grouping/virtualization tests pass (flattening, collapse/expand, key
      stability, group-header a11y); `groupCounts` facet-vs-row-filter cases pass; the
      1,000+ attendees manual check is recorded; `@runsheet/ui` DataTable coverage is
      real or an explicit Storybook test command is recorded.

## Test Expectations

- [ ] This task IS the test coverage.

## Validation

- [ ] `pnpm test`
- [ ] `pnpm test:integration` (needs `TEST_DATABASE_URL`)
- [ ] `pnpm --filter @runsheet/dashboard test -- src/modules/attendees`

## Permission / Security Notes

- Tests prove permission enforcement, workspace/event isolation, per-field
  permissions, and the no-token/no-flow guarantees.

## Activity Logging Notes

- Tests assert correct activity types + safe metadata (no free-text/secret).

## Handoff Notes

- Task 16 runs the full gate sweep and records results.
