# Workspace Deactivation

## Status

shipped

This spec covers the deactivation-only workspace closure flow. Hard
deletion, retention, billing cancellation, file purge, anonymization,
backup retention, and the ops worker needed for any of those are
**deferred future work**. No companion spec, task directory, or
implementation ships from this spec.

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Evidence: migration `0003_amusing_korath.sql` adds
  `workspaces.deactivated_at` and `deactivated_by`; mutations
  [apps/api/src/modules/workspaces/mutations/deactivate-workspace.ts](../../apps/api/src/modules/workspaces/mutations/deactivate-workspace.ts)
  and `restore-workspace.ts`; query
  `apps/api/src/modules/workspaces/queries/restorable-workspace.ts`;
  central guard extension `allowDeactivated` at
  `apps/api/src/modules/workspaces/members/access.ts`; permission
  catalog includes `workspace.deactivate` and `workspace.restore`;
  activity types `workspace.deactivated` and `workspace.restored`
  recorded in `apps/api/src/modules/workspaces/workspace/activity.ts`;
  integration coverage at `…/workspace/deactivation.integration.test.ts`
  and unit `mutations/deactivate-workspace.test.ts`; template
  `system.workspace_deactivated.v1` enqueued from the mutation; dashboard
  closed-route `apps/dashboard/src/routes/_app/$workspaceSlug.closed.tsx`,
  workspace switcher closed section, danger-zone deactivate dialog,
  restore surface, hooks `use-deactivate-workspace.ts`,
  `use-restore-workspace.ts`.
- Remaining gaps: none against this spec. Hard-delete / purge work is
  explicit future scope and out of audit.

## Context

[0005-workspace-settings.md](0005-workspace-settings.md) renders the
Danger zone "Delete workspace…" button as a disabled placeholder.
[docs/domains/workspaces.md §Workspace Deactivation](../domains/workspaces.md)
lists deactivation as a future capability and
[0001-core-foundation.md §Non-Goals](0001-core-foundation.md) excludes
workspace `status` and disabling. There is no implementation today: no
backend mutation, no lifecycle column on `workspaces`, no UI flow.
Customers cannot self-offboard. The Danger zone has carried product
copy ("after a 30-day grace period") that promised behavior the
backend did not deliver; that string has been neutralized in
[packages/i18n/src/locales/en/workspace-settings.ts](../../packages/i18n/src/locales/en/workspace-settings.ts).

This spec introduces the smallest product flow that lets an Owner
close a workspace reversibly and lets the same Owner restore it
later. The workspace row is preserved indefinitely. Hard deletion is
**not** promised by this spec; if it is ever introduced, it needs its
own retention/compliance review.

Affected personas:

- **Owner** — initiates deactivation; initiates restore.
- **Admin and other active members** — lose access immediately when a
  workspace is deactivated; receive a best-effort email notification;
  regain access automatically when the Owner restores.
- **Portal contacts and other holders of external token-bearing
  links** — see a generic closed-workspace response while the
  workspace is deactivated; never see workspace details leak.

## Goals

- Let a workspace Owner deactivate the workspace from the Danger zone
  in workspace settings with a single destructive confirmation.
- Let the same Owner restore the workspace at any time, with no
  grace-window limit. Restore re-enables access for every membership
  that existed at deactivation time.
- Block every workspace-scoped mutation and most workspace-scoped
  reads on a deactivated workspace through a single central guard,
  without per-resolver opt-ins.
- Send a best-effort notification email to every active workspace
  member when a workspace is deactivated, using the existing
  transactional-email infrastructure
  ([0010](0010-transactional-email-infrastructure.md)).
- Surface deactivated workspaces in the workspace switcher only to
  Owners, in a separate Closed section, so an Owner can reach the
  restore action without seeing the workspace mixed in with active
  ones.
- Record canonical activity rows for both deactivation and restore
  on the workspace, in the same transaction as the state change.

## Non-Goals / Out of Scope

- **Hard deletion of workspace data.** No row removal, no S3 purge,
  no partner-contact anonymization, no DSR automation, no backup
  retention work. Tracked as deferred future work, not in this spec.
- **Grace period or scheduled hard delete.** Restore is unbounded in
  time; no `scheduled_delete_at` column ships from this spec.
- **Billing cancellation, refunds, final invoices.** Billing does not
  exist in MVP per
  [docs/domains/workspaces.md §Billing Restrictions](../domains/workspaces.md).
  Future billing coordination is owned by the billing spec, not
  here.
- **Multi-step deactivation wizard.** The flow is a single confirm
  dialog. Data export, billing review, and similar wizard steps are
  not in scope and are not required for the MVP customer-
  offboarding need.
- **Ops/admin tooling for restore or destructive cleanup.** Out of
  band; any ops-only restore or hard-delete surface requires a future
  approved spec.
- **Bulk workspace administration.** Out of scope.
- **Workspace transfer to a different organization or billing
  account.** Out of scope.
- **`workspaces.status` enum.** Not introduced. The lifecycle
  primitive is a nullable timestamp; the precursor amendment to
  [0001 §Non-Goals](0001-core-foundation.md) covers a lifecycle
  primitive without committing to a generic status column.
- **`workspace.delete` product permission key.** Not introduced.
  [CONVENTIONS §Deletion Conventions](../ai/CONVENTIONS.md) reserves
  `*.delete` for non-destructive product action; the action here is
  named `workspace.deactivate` instead.
- **`workspace.hard_deleted` activity type.** Not introduced. If
  administrative hard delete ever ships, it requires its own
  ops/audit-log design and is not part of the product activity
  catalog.

## Product Docs Consulted

- [docs/README.md](../README.md)
- [docs/product/mvp.md](../product/mvp.md) §Workspaces
- [docs/product/vision.md](../product/vision.md) §Workspace
- [docs/product/glossary.md](../product/glossary.md) — workspace

## Domain Docs Consulted

- [docs/domains/workspaces.md](../domains/workspaces.md) §Workspace
  Deactivation, §Workspace Roles, §Billing Restrictions, §Security
  Rules
- [docs/domains/activity.md](../domains/activity.md) §Workspace
  Activity, §Security Rules
- [docs/domains/events.md](../domains/events.md) §Deletion (used only
  to confirm we do not mutate event status on workspace
  deactivation)
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md) §Deletion
  Conventions, §Permission Naming, §Activity Conventions, §Workspace
  Isolation
- [docs/ai/SPEC_TEMPLATE.md](../ai/SPEC_TEMPLATE.md)
- [docs/dev/operating-manual.md](../dev/operating-manual.md) §4
  (transactions), §9 (dashboard rules), §13 (tests)

## Decisions Applied

The list below crystallizes the decisions previously tracked as
D1–D17 in this spec's earlier decision-stub revision. Each entry
states the decision and, where useful, the reason it was chosen
over alternatives. The non-binding baseline that lived in the
earlier draft is removed; this section is now authoritative.

- **D1 — Model: deactivation-only.** The workspace row is preserved
  indefinitely. Deactivation is reversible at any time. No hard
  delete and no scheduled hard delete ship from this spec. Avoids
  conflicting with the `activity_log.workspace_id` `ON DELETE
  CASCADE` FK and the `files.workspaceId` `ON DELETE RESTRICT` FK,
  both of which would require coordinated cleanup work this spec
  does not commit to.
- **D2 — Initiator: Owner only.** Caller must be an active workspace
  member with the Owner system role. There is no
  ownership-transfer prerequisite — the workspace is exiting
  wholesale, so 0014's last-Owner protection does not apply.
- **D3 — Active-event handling: preserve.** No event-status mutation
  on deactivation. The central status guard makes events
  inaccessible while the workspace is deactivated. Restore re-
  enables access without touching event rows.
- **D4 — Billing: owned by 0020.** Billing subscription
  cancellation coordination is defined by 0020. This spec does
  not define refund or invoice behavior, and restore does not
  reactivate subscriptions.
- **D5 — Retention and compliance: deferred.** No file purge, no
  partner-contact anonymization, no DSR automation, no backup
  retention promise. The conservative posture is that nothing is
  destroyed by this spec; any future destruction is gated on
  privacy/compliance sign-off.
- **D6 — Email: best-effort to active members.** A
  `system.workspace_deactivated.*` template enqueues a best-effort
  email to every active workspace member when the mutation
  succeeds. Email-delivery outages must not block deactivation.
  Mirrors the `createWorkspace` welcome-email criticality
  classification in
  [0010](0010-transactional-email-infrastructure.md). No restore
  email in this spec; restore is Owner-driven and visible inside the
  dashboard.
- **D7 — Restore: Owner self-service, indefinite.** The same Owner-
  system-role check gates restore as deactivation. No grace-window
  limit. No ops-only restore surface in this spec.
- **D8 — Propagation: central guard.** A workspace-status check is
  injected in `requireWorkspacePermission`
  ([apps/api/src/modules/workspaces/members/access.ts](../../apps/api/src/modules/workspaces/members/access.ts))
  between `resolveMembershipAccess` and
  `assertWorkspaceAccessPermission`. The default rejects deactivated
  workspaces. Restore-side calls pass `allowDeactivated: true` (see
  D16). No per-resolver ad-hoc workspace-status checks.
- **D9 — UI: single destructive confirmation dialog.** Lives in the
  workspace settings Danger zone. Uses the `@runsheet/ui` dialog
  primitive (same primitive used by 0014's `leaveWorkspace`).
  Typed workspace-name confirmation gates submit. No multi-step
  wizard.
- **D10 — Switcher visibility: Closed section for Owners.** Active
  workspaces stay in the normal list. Deactivated workspaces appear
  in a separate Closed section, visible only to Owners of those
  workspaces. Recent-workspace selection (`lastWorkspaceSlug`)
  never auto-redirects into a deactivated workspace.
- **D11 — Post-deactivation: stay signed in, redirect to
  `/workspaces`.** Sessions are user-scoped and remain valid for
  other workspaces. After a successful mutation the dashboard
  refetches the bootstrap query and navigates to `/workspaces` with
  an inline `role="status"` success banner anchored to the
  deactivated workspace.
- **D12 — External token-bearing surfaces: generic closed response.**
  Invitations
  ([0006](0006-workspace-members-and-invitations.md)) reject on a
  deactivated workspace inside the accept transaction. Order
  portal links, briefing pages, and any other external token-
  bearing endpoints return a generic "workspace is closed" response
  and do not leak workspace existence, name, or any workspace-
  scoped data. (External endpoints are amended in their respective
  specs; the amendments listed in §Required Amendments scope this
  exactly.)
- **D13 — Slug reservation: keep reserved indefinitely.** The
  workspace row is preserved, so the slug is never reused. No slug-
  reuse logic ships.
- **D14 — Verb: "Deactivate".** Product copy uses "Deactivate
  workspace" / "Deactivated" / "Deactivate". "Delete" is wrong
  because the action is reversible and non-destructive; "Schedule
  deletion" is wrong because no hard-delete schedule exists; "Close"
  was considered but "Deactivate" matches the data column
  (`deactivated_at`), the activity types (`workspace.deactivated` /
  `workspace.restored`), and the permission keys
  (`workspace.deactivate` / `workspace.restore`). The existing
  disabled-placeholder i18n key
  `workspaceSettings.dangerZone.delete` may retain its key path to
  minimize churn; visible strings on the active flow use
  "Deactivate". Translation review is a precondition of
  implementation; the lock here is for English source copy.
- **D15 — Activity catalog: two new canonical types.**
  `workspace.deactivated` and `workspace.restored`. No
  `workspace.hard_deleted` in this spec. Both target the workspace.
- **D16 — Restore auth mechanism: `allowDeactivated: true` opt-out
  on the central helper.** The restore mutation and a single
  Owner-only read query that powers the restore surface are the
  only callers that pass `allowDeactivated: true`. The guard still
  verifies authenticated session, active membership row, and Owner
  role; only the deactivation status check is bypassed.
- **D17 — Framing: implementation-ready.** All decisions above are
  locked for this spec. Any further hard-delete / retention /
  billing decision-making is deferred future work.

## Data Model Changes

Two nullable columns on `workspaces`:

| Column | Type | Default | Notes |
| --- | --- | --- | --- |
| `deactivated_at` | `timestamptz` NULL | `NULL` | When non-null, the workspace is deactivated. The single source of truth for the lifecycle state. |
| `deactivated_by` | `uuid` NULL, FK `users.id` `ON DELETE SET NULL` | `NULL` | Attribution. Cleared if the deactivating user is later deleted. |

Migration notes:

- Both columns are nullable; no backfill is required. All existing
  workspace rows remain active by default (both columns `NULL`).
- A precursor amendment to
  [0001 §Non-Goals](0001-core-foundation.md) lifts the exclusion of
  workspace lifecycle primitives. The amendment is performed as part
  of task 01 in the task directory; no `workspaces.status` enum is
  introduced.
- No new tables, no new indexes are required for MVP. The central
  guard reads `workspaces.deactivated_at` per workspace-scoped
  request via the existing repository path; an index on the new
  column is only worthwhile if a future query needs to enumerate
  deactivated workspaces across the table, which 0015a does not.

Cascade behavior on the existing FKs is **unchanged**:

- `activity_log.workspace_id` keeps `ON DELETE CASCADE`. Under 0015a
  the workspace row is never deleted, so the cascade never fires.
- `files.workspaceId` keeps `ON DELETE RESTRICT`. Same reason.
- The other six workspace-scoped tables
  (`workspace_memberships`, `workspace_invitations`, `roles`,
  `events`, `event_dates`, `event_memberships`) keep their current
  cascade behavior, untouched by this spec.

## API or Handler Changes

Two new mutations, one new query, and a central-guard extension.

### Mutation: `deactivateWorkspace`

```graphql
type Mutation {
  deactivateWorkspace(
    workspaceId: ID!
    input: DeactivateWorkspaceInput
  ): DeactivateWorkspacePayload!
}

input DeactivateWorkspaceInput {
  """
  Reserved for future product use. The 0015a MVP does not persist
  caller-supplied text in activity metadata.
  """
  reason: String
}

type DeactivateWorkspacePayload {
  workspace: Workspace!
}
```

Behavior:

1. `requireAuth(ctx)`.
2. `requireWorkspacePermission(ctx, workspaceId, 'workspace.deactivate')`
   — the central helper resolves the caller's active membership,
   verifies the workspace is not already deactivated (default
   behavior), and asserts the caller holds `workspace.deactivate`.
   Non-member or cross-workspace `workspaceId` returns `NOT_FOUND`
   to match the 0014 enumeration-leak convention. Active non-Owner
   member returns `FORBIDDEN`.
3. Inside a transaction:
   - Conditional update: `UPDATE workspaces SET deactivated_at =
     now(), deactivated_by = $1, updated_at = now() WHERE
     id = $2 AND deactivated_at IS NULL RETURNING *`. If the
     conditional returns no row, surface `WORKSPACE_ALREADY_DEACTIVATED`.
   - Write `workspace.deactivated` activity via the shared
     `recordActivity` helper. Metadata: `{}`.
   - Enqueue a best-effort `system.workspace_deactivated.*` email
     into the existing 0010 outbox for every active workspace
     member except the deactivating Owner. Outbox enqueue failures
     are logged and swallowed; they do not roll the transaction
     back (mirrors `createWorkspace`'s best-effort welcome-email
     pattern).
4. Return `{ workspace: <updated row> }`.

Validation:

- `workspaceId` must resolve to a workspace the caller has an active
  Owner membership in.
- `input.reason` is optional. If present, trimmed; rejected when its
  trimmed length exceeds 500 characters.
- No other input fields.

Idempotency: a second `deactivateWorkspace` call on an already-
deactivated workspace returns `WORKSPACE_ALREADY_DEACTIVATED` from
the conditional update. The dashboard treats this as a recoverable
state (banner: "This workspace is already deactivated") and refetches
the bootstrap query.

### Mutation: `restoreWorkspace`

```graphql
type Mutation {
  restoreWorkspace(workspaceId: ID!): RestoreWorkspacePayload!
}

type RestoreWorkspacePayload {
  workspace: Workspace!
}
```

Behavior:

1. `requireAuth(ctx)`.
2. `requireWorkspacePermission(ctx, workspaceId, 'workspace.restore',
   { allowDeactivated: true })` — same checks as the deactivate
   mutation but the deactivation guard is bypassed because the very
   purpose of this call is to flip the workspace back to active.
3. Inside a transaction:
   - Conditional update: `UPDATE workspaces SET deactivated_at =
     NULL, deactivated_by = NULL, updated_at = now() WHERE
     id = $1 AND deactivated_at IS NOT NULL RETURNING *`. If the
     conditional returns no row, surface
     `WORKSPACE_NOT_DEACTIVATED`.
   - Write `workspace.restored` activity. Metadata:
     `{ previously_deactivated_at: string, previously_deactivated_by: uuid | null }`.
4. Return `{ workspace: <updated row> }`.

No email is sent on restore. Members regain access on the next
request; restore is Owner-initiated from inside the dashboard.

### Query: `restorableWorkspace`

```graphql
type Query {
  """
  Returns the deactivated workspace the caller can restore.
  Returns null if the caller is not an Owner of any deactivated
  workspace with this id.
  """
  restorableWorkspace(workspaceId: ID!): Workspace
}
```

Behavior:

- Calls `requireWorkspacePermission(ctx, workspaceId, 'workspace.restore',
  { allowDeactivated: true })`.
- Returns the workspace row only if `deactivated_at IS NOT NULL`.
- Otherwise returns null (do not throw — the restore surface uses
  this to decide whether to render the restore page or redirect to
  the active workspace).

This is the only read endpoint that bypasses the central
deactivation check. All other workspace-scoped queries continue
through their existing resolvers and inherit the central guard's
default rejection.

### Central guard extension

Update the signature of `requireWorkspacePermission` in
[apps/api/src/modules/workspaces/members/access.ts](../../apps/api/src/modules/workspaces/members/access.ts):

```ts
requireWorkspacePermission(
  ctx: GraphQLContext,
  workspaceId: string,
  requiredKey: string,
  opts?: { allowDeactivated?: boolean },
): Promise<MembershipAccess>;
```

Behavior:

- After `resolveMembershipAccess` succeeds (member is active and
  authenticated) and before `assertWorkspaceAccessPermission` runs,
  load the workspace row and read `deactivated_at`.
- If `deactivated_at IS NOT NULL` and `opts?.allowDeactivated` is not
  `true`, throw the appropriate error. Use `NOT_FOUND` to keep parity
  with the rest of the workspace-isolation error model — the
  workspace is not reachable to the caller's normal flow. (The
  dashboard treats `NOT_FOUND` on the active workspace boundary as
  a redirect-to-`/workspaces` signal, which is the desired UX.)
- If `opts.allowDeactivated === true`, skip the deactivation check
  but still run the permission assertion. This is the only path the
  restore mutation and the restorable-workspace query use.

Cross-workspace queries returning the user's workspaces (the
workspace switcher's `me.workspaces` field) are updated separately
in the dashboard task — see §UI Notes — to partition into active
and Closed sections; the backend exposes the membership rows with
the workspace row's `deactivated_at` already in scope. No new
filter is introduced at the backend resolver level beyond what
already returns the row; the partitioning is a dashboard concern.

## Permissions

Two new product permission keys, both workspace-scoped:

| Key | Scope | System roles holding it | Notes |
| --- | --- | --- | --- |
| `workspace.deactivate` | workspace | Owner only | Granted only to the Owner system role. Custom workspace roles cannot hold this key in MVP. |
| `workspace.restore` | workspace | Owner only | Same scope, same role. The `allowDeactivated: true` opt-out is the only path that bypasses the deactivation guard. |

Naming follows the `domain.resource_or_action` pattern in
[CONVENTIONS §Permission Naming](../ai/CONVENTIONS.md). No
`workspace.delete` product key is introduced; CONVENTIONS reserves
`*.delete` for non-destructive product action, and administrative
hard delete is not a product permission.

Permission catalog updates are owned by the permissions task in the
task directory. The Owner system role's seeded permission set is
extended with the two new keys.

Backend authorization is mandatory and is delegated to the central
`requireWorkspacePermission` helper. Frontend permission guards are
convenience only.

## Activity Log

Two new canonical workspace activity types, both written through the
existing `recordActivity` helper inside the same transaction as the
state change.

| Type | Target | Metadata | Notes |
| --- | --- | --- | --- |
| `workspace.deactivated` | workspace | `{}` | No user-supplied text is persisted in activity metadata. |
| `workspace.restored` | workspace | `{ previously_deactivated_at: string, previously_deactivated_by: uuid \| null }` | Captures the prior deactivation window for audit. |

Summary strings are composed at write time per
[activity.md §Workspace Activity](../domains/activity.md). The exact
English summaries live in the activity helper, not in this spec, but
follow the existing pattern (actor name + verb + workspace name).

Both types are added to `apps/api/src/core/activity/types.ts` and to
[docs/domains/activity.md §Workspace Activity](../domains/activity.md)
as part of the spec/domain-amendment task. No
`workspace.hard_deleted` type is added.

## File Handling, If Relevant

Not applicable. Workspace logos (`workspace_logo` file kind) and
other workspace-scoped files are not touched by this spec. The
central guard hides files from API reads while the workspace is
deactivated; no file rows are mutated and no S3 objects are
deleted.

## Token/Code Handling, If Relevant

External token-bearing surfaces must behave coherently when the
workspace they belong to is deactivated. This spec amends the
relevant specs (see §Required Amendments) so that:

- `acceptWorkspaceInvitation` (owned by
  [0006](0006-workspace-members-and-invitations.md)) checks the
  workspace's `deactivated_at` inside the accept transaction. If
  the workspace is deactivated, the mutation rejects with
  `INVALID_INPUT` and a code that maps to "This workspace is no
  longer accepting members." The invitation row is marked revoked
  with reason `workspace_deactivated`.
- Order portal links, briefing pages, and other external
  token-bearing endpoints return a generic closed-workspace
  response (HTTP 410-equivalent at the GraphQL layer) that contains
  no workspace identity, name, or metadata. The exact response shape
  per surface lives in those surfaces' specs.

No new tokens, hashes, or codes are introduced by this spec.

## Validation Rules

- `workspaceId` must resolve to a workspace the caller is an active
  member of. Cross-workspace ids return `NOT_FOUND` to avoid
  enumeration leaks.
- The caller must hold the Owner system role on that workspace.
  Active non-Owner members receive `FORBIDDEN`.
- `deactivateWorkspace` is idempotent in shape but returns
  `WORKSPACE_ALREADY_DEACTIVATED` when called on a workspace whose
  `deactivated_at` is already non-null. The dashboard maps this to
  a recoverable state.
- `restoreWorkspace` returns `WORKSPACE_NOT_DEACTIVATED` when called
  on a workspace whose `deactivated_at` is already null.
- `input.reason` on `deactivateWorkspace` is reserved for future
  product use and ignored by the 0015a MVP.
- All other workspace-scoped mutations (e.g. `updateWorkspace`,
  `inviteWorkspaceMember`, `removeWorkspaceMember`,
  `leaveWorkspace`, `transferWorkspaceOwnership`,
  `acceptWorkspaceInvitation`) reject through the central guard
  when the workspace is deactivated.

## State Transitions

| From | To | Trigger | Actor | Records |
| --- | --- | --- | --- | --- |
| active (`deactivated_at IS NULL`) | deactivated (`deactivated_at IS NOT NULL`) | `deactivateWorkspace` | Owner | `workspace.deactivated` activity; best-effort member emails |
| deactivated | active | `restoreWorkspace` | Owner | `workspace.restored` activity |

Both transitions are reversible; restore is unbounded in time.
There are no other states and no automatic transitions.

## UI Notes

### Danger zone (workspace settings)

- Lives in the existing Danger zone of
  [`/:workspaceSlug/settings`](0005-workspace-settings.md), beneath
  the Transfer ownership and Leave workspace rows added by
  [0014](0014-member-self-leave-and-ownership-transfer.md).
- The previously-disabled "Delete workspace…" row becomes an active
  "Deactivate workspace" row, visible only to Owners. Non-Owner
  members see the row disabled with helper copy "Only the workspace
  Owner can deactivate this workspace."
- Clicking the row opens a destructive confirmation dialog using
  the existing `@runsheet/ui` destructive dialog primitive
  (same primitive used by 0014's Leave workspace and Transfer
  ownership dialogs).
- Dialog content:
  - Title (i18n): "Deactivate `{workspace name}`?"
  - Body: short description of what deactivation means in product
    terms — team members lose access immediately, you can restore
    at any time, no data is removed.
  - Confirmation input: "Type `{workspace name}` to confirm." The
    Deactivate button is disabled until the typed value matches the
    workspace name case-insensitively and after trimming.
  - Optional reason picker: omitted from MVP. If a future product
    revision wants it, it must define safe storage/display rules
    before using `DeactivateWorkspaceInput.reason`.
  - Buttons: Cancel (default focus) / Deactivate workspace
    (destructive variant, disabled until typed value matches).
- On success: the dashboard refetches `AppBootstrapQuery` and
  navigates to `/workspaces`. An inline `role="status"` success
  banner on `/workspaces` is anchored to the deactivated workspace
  row showing "Workspace `{name}` deactivated. Open the Deactivated
  workspaces section to restore it."
- Error mapping:
  - `WORKSPACE_ALREADY_DEACTIVATED` → close dialog, refetch
    bootstrap, redirect to `/workspaces` with the same success
    banner.
  - `FORBIDDEN` / `NOT_FOUND` → close dialog, toast "You can no
    longer deactivate this workspace."
  - Network / unknown → inline `AlertMessage` tone `error` above
    the input. Destructive button re-enables; typed value
    preserved.
- The button stays in the Danger zone after deactivation (the page
  is no longer reachable for that workspace, so this is moot for
  the active path; relevant only on race-loss).

### Workspace switcher

- Active workspaces remain in the existing top group.
- A new "Closed" group, rendered only when the caller is the Owner-
  of-record of at least one deactivated workspace, lists those
  workspaces under a `DropdownMenuLabel` "Closed" with a small
  "Deactivated" badge per row.
- Selecting a closed-group row navigates to the restore surface
  (see below). `writeLastWorkspaceSlug` never records a deactivated
  workspace's slug.
- Active list and recent-workspace boot logic exclude deactivated
  workspaces.

### Restore surface

- New dashboard route: `/:workspaceSlug/closed`. The route lives
  under the workspace boundary but bypasses the deactivation guard
  via the `restorableWorkspace` query (which uses
  `allowDeactivated: true`).
- Layout: minimal centered card (no sidebar). Shows workspace name,
  logo (read from the existing `Workspace.logo` field — the file
  itself is unchanged), a "Deactivated" status badge, when it was
  deactivated, and who deactivated it (when available).
- Primary action: "Restore workspace". Affirmative (not destructive)
  styling; one click restore. No second confirmation — restore is
  the recoverable direction.
- Secondary action: "Back to workspaces" links to `/workspaces`.
- On success: refetch bootstrap; navigate to the workspace's events
  page (or wherever the default landing route is).
- 404 handling: a non-Owner navigating directly to
  `/:workspaceSlug/closed` (or to a slug that is not deactivated)
  sees the standard 404 page. The restorableWorkspace query
  returning null is enough to trigger this.

### Error states and accessibility

- Confirmation dialog: focus management mirrors 0014's leave/
  transfer dialogs; focus enters the typed-confirmation input;
  Escape behaves as Cancel; focus returns to the trigger on close.
- Workspace switcher: closed-group rows include
  `aria-describedby` pointing at a short hidden description ("Closed
  workspace. Opens the restore page.") and a visible "Deactivated"
  badge.
- Restore page: announced to assistive technology via the heading
  and the status badge; the primary button is the default focus.
- Mobile: the destructive dialog uses the existing mobile
  bottom-sheet variant. The restore page is full-width centered
  card.

### i18n

- New keys live under `workspaceSettings.dangerZone.deactivate.*`
  for the active flow, and `workspaces.closed.*` for the restore
  page. The existing
  `workspaceSettings.dangerZone.delete.*` key path may stay (no
  rename to minimize churn) but its visible strings are updated to
  reflect "Deactivate" language. The implementation task picks the
  cleanest of those two options.
- Workspace switcher closed-group strings live under
  `shell.workspaceSwitcher.closedWorkspaces`.
- Translation review is a precondition of implementation; this spec
  locks the English source.

## Test Plan

Backend testing follows the convention in
[operating-manual.md §13](../dev/operating-manual.md):
pure/lightweight tests are `*.test.ts` co-located with the helper;
DB/app-backed tests are `*.integration.test.ts` under
`apps/api/src/modules/workspaces/<concern>/`; shared helpers live in
`apps/api/test/**`.

Dashboard testing follows
[apps/dashboard/CLAUDE.md](../../apps/dashboard/CLAUDE.md): Vitest
`*.test.ts` for pure logic, hooks, decision helpers, and error
mapping co-located beside the helper. UI behavior is verified
manually via the preview workflow.

### Backend integration tests (in `apps/api/src/modules/workspaces/`)

- `deactivateWorkspace` happy path: Owner caller, workspace becomes
  `deactivated_at IS NOT NULL`, `deactivated_by` matches the
  caller, `workspace.deactivated` activity row written with no
  user-supplied metadata.
- `deactivateWorkspace` rejects unauthenticated caller (`UNAUTHENTICATED`).
- `deactivateWorkspace` rejects non-Owner active member (`FORBIDDEN`).
- `deactivateWorkspace` rejects non-member / cross-workspace
  (`NOT_FOUND`).
- `deactivateWorkspace` returns `WORKSPACE_ALREADY_DEACTIVATED` on a
  second call.
- `deactivateWorkspace` enqueues best-effort emails into the outbox
  for every active workspace member except the deactivating Owner;
  outbox enqueue failure does not roll the transaction back.
- `deactivateWorkspace` does not mutate event statuses (events
  with `status='active'` remain `'active'` after deactivation).
- `restoreWorkspace` happy path: Owner caller against a deactivated
  workspace, columns cleared, `workspace.restored` activity written.
- `restoreWorkspace` rejects non-Owner.
- `restoreWorkspace` returns `WORKSPACE_NOT_DEACTIVATED` on an
  active workspace.
- Central guard: deactivated workspace rejects every other
  workspace-scoped mutation (smoke test exercising `updateWorkspace`,
  `inviteWorkspaceMember`, and a representative event mutation).
- `acceptWorkspaceInvitation` rejects when target workspace is
  deactivated, marking the invitation revoked with reason
  `workspace_deactivated`.
- `leaveWorkspace` rejects when workspace is deactivated.
- `transferWorkspaceOwnership` rejects when workspace is deactivated.
- `restorableWorkspace` query returns null for non-Owner and for
  active workspaces; returns the row for Owner-of-record of a
  deactivated workspace.
- Activity metadata for both new types contains no tokens, hashes,
  raw URLs, storage keys, IPs, user agents, or email addresses.

### Dashboard helper tests (co-located `*.test.ts`)

- Typed-name confirmation matcher (case-insensitive, trim-tolerant).
- Deactivate-decision predicate (when the button should render
  enabled vs disabled based on viewer role).
- Workspace switcher partitioning helper: given a list of
  memberships with `deactivated_at` annotations, returns
  `{ active[], closed[] }` correctly; closed list only includes
  workspaces where the viewer is Owner-system-role.
- Restore surface render decision: given `restorableWorkspace`
  query result and viewer role, returns the right of
  {render-restore-page, redirect-to-events, render-404}.
- Error-code mapping for both mutations.
- Post-deactivation redirect helper: chooses `/workspaces`.

### Manual QA (preview workflow)

- Owner deactivates a workspace: dialog opens, typed-name gate
  works, success redirects to `/workspaces` with inline banner,
  workspace appears in the Closed section of the switcher.
- Member of the same workspace: refreshes page, sees `NOT_FOUND`
  fallback, lands on `/workspaces` with no Closed section.
- Owner opens the Closed group, navigates to the restore surface,
  restores. Workspace reappears in the active list; events page
  returns the same content as before.
- Active events appear unchanged after restore.
- Workspace slug is unchanged and remains reserved (visiting the
  slug while deactivated 404s for non-Owner; navigates to
  `/:workspaceSlug/closed` for Owner).
- No hard-delete promise appears in any visible copy.
- Network-failure mid-deactivation: error inline; retry works.

## Acceptance Criteria

1. The `deactivateWorkspace(workspaceId, input)` mutation exists,
   requires `workspace.deactivate`, and is callable only by an
   active Owner workspace member.
2. The `restoreWorkspace(workspaceId)` mutation exists, requires
   `workspace.restore`, uses the `allowDeactivated: true` opt-out
   on the central guard, and is callable only by an active Owner
   workspace member.
3. A deactivated workspace rejects every workspace-scoped mutation
   except restore via the central guard. Cross-workspace ids return
   `NOT_FOUND`; active non-Owner active members of the same
   workspace receive `FORBIDDEN` on workspace-update-style
   mutations.
4. `workspaces.deactivated_at` and `workspaces.deactivated_by`
   columns exist and behave as documented; no `workspaces.status`
   column is introduced.
5. `workspace.deactivated` and `workspace.restored` are canonical
   activity types in
   [docs/domains/activity.md](../domains/activity.md) and in the
   API's activity type registry, with the documented metadata
   shape. No `workspace.hard_deleted` type is added.
6. Activity rows are written inside the same transaction as the
   state change.
7. Member notification emails are enqueued best-effort into the
   0010 outbox at deactivation time; enqueue failure does not roll
   the deactivation back.
8. `acceptWorkspaceInvitation` rejects when its target workspace is
   deactivated, marking the invitation revoked with reason
   `workspace_deactivated`.
9. `leaveWorkspace` and `transferWorkspaceOwnership` reject when
   the workspace is deactivated.
10. The Danger zone "Deactivate workspace" affordance is Owner-only
    and uses a single destructive confirmation dialog with typed
    workspace-name confirmation.
11. After deactivation, the dashboard refetches the bootstrap query
    and redirects to `/workspaces` with an inline success banner
    anchored to the deactivated workspace.
12. The workspace switcher exposes deactivated workspaces only to
    their Owner-of-record in a separate Closed section; recent-
    workspace boot logic never auto-redirects into a deactivated
    workspace.
13. The `/:workspaceSlug/closed` route renders only for the Owner
    of a deactivated workspace via the `restorableWorkspace` query;
    all other callers see the standard 404.
14. The slug is preserved indefinitely while deactivated; no slug
    reuse logic is introduced.
15. No visible copy promises hard deletion, scheduled deletion, or
    a grace period.
16. Backend integration tests cover the cases listed in §Test Plan;
    dashboard helper tests cover the pure-logic items.
17. No `workspace.delete` permission key is added to the catalog;
    no `workspaces.status` enum is added.
18. The amendments listed in §Required Amendments are merged in the
    same release.

## Required Amendments

These amendments are owned by the implementation task directory
(task 01) and land alongside the schema/code work. They are listed
here for traceability:

- [0001-core-foundation.md §Non-Goals](0001-core-foundation.md):
  qualify the exclusion of workspace `status`/disabling so this
  spec's lifecycle primitive (the two timestamp/FK columns) is
  permitted. Note that no `status` enum is introduced.
- [0005-workspace-settings.md](0005-workspace-settings.md): replace
  the disabled "Delete workspace" placeholder description with the
  active deactivation flow and the cross-reference to this spec.
- [0006-workspace-members-and-invitations.md](0006-workspace-members-and-invitations.md):
  document that `acceptWorkspaceInvitation` rejects on a deactivated
  workspace and revokes the invitation with reason
  `workspace_deactivated`.
- [0014-member-self-leave-and-ownership-transfer.md](0014-member-self-leave-and-ownership-transfer.md):
  document that `leaveWorkspace` and `transferWorkspaceOwnership`
  reject on a deactivated workspace.
- [docs/domains/workspaces.md §Workspace Deactivation](../domains/workspaces.md):
  replace the "future capability" framing with the locked
  primitive and a forward reference to this spec.
- [docs/domains/activity.md §Workspace Activity](../domains/activity.md):
  add `workspace.deactivated` and `workspace.restored` to the
  canonical catalog with metadata shapes.

These amendments are docs-only; they do not change behavior on
their own but lock the surrounding documentation in step with the
implementation.

## Rollout/Migration Notes

- **No backfill required.** Both new columns are nullable and
  default to `NULL`, leaving every existing workspace active.
- **No feature flag.** The new mutations and the new central-guard
  branch ship together; once merged, the feature is live for
  Owners of all workspaces.
- **Order of merges:**
  1. Docs amendments (task 01).
  2. Schema migration (task 02).
  3. Central guard extension (task 03).
  4. Mutations (tasks 04, 05).
  5. Cross-spec mutation amendments (task 06).
  6. Email integration (task 07).
  7. Backend tests (task 08).
  8. Dashboard work (tasks 09–13).
  9. Dashboard tests (task 14).
  10. Manual QA pass (task 15).
- **Reversibility.** The schema migration is a column-add; rolling
  back drops the two columns. No data loss. If a workspace is
  deactivated before rollback, the rollback effectively reactivates
  it; document this in the migration PR.

## Implementation Tasks

The task directory is
[docs/tasks/0015-workspace-deactivation-and-deletion/](../tasks/0015-workspace-deactivation-and-deletion/).
See the `README.md` there for ordered task files, the dependency
graph, and the suggested PR cadence.

## Open Questions

None. All decisions D1–D17 are locked above. Hard
deletion, retention, billing cancellation, file purge, anonymization,
backup retention, and any ops worker required for those are
intentionally out-of-scope here.

## Deferred Future Work

Out of scope for this spec; listed here to make the boundary
explicit for future agents and reviewers.

If a successor spec opens, it will own:

- Workspace hard delete, if approved as an administrative operation,
  including any CONVENTIONS waiver decision for `*.delete` semantics.
- Retention timelines for activity rows, partner contacts, files,
  invoices, and audit data.
- S3 / object-storage cleanup; the two-phase pattern using the
  existing `files_storage_cleanup_idx` partial index.
- Partner-contact anonymization on hard delete.
- Backup retention policy; DSR (data subject request) handling.
- Billing cancellation and final invoice coordination are implemented
  by [0020 Billing & Subscription MVP](0020-billing-and-subscription-mvp.md):
  deactivation enqueues cancel-at-period-end through
  `billing_action_outbox`, while refunds remain an operational Stripe
  Dashboard concern outside 0015.
- The ops worker / scheduled-job platform required for any of the
  above (mirroring the
  [0010 email worker](0010-transactional-email-infrastructure.md)
  pattern but as a separate process).
- Any `activity_log.workspace_id` FK relaxation (currently
  `ON DELETE CASCADE`) or alternate audit-log archive.
- Any `files.workspaceId` FK considerations (currently
  `ON DELETE RESTRICT`) needed for workspace-row removal.
- Any ops/audit-log type needed for administrative hard delete, if
  that work is ever introduced.

No successor spec or task directory is created by this work. Sign-off
for any future hard-delete/retention effort requires Legal/Privacy,
Security, Finance (when billing exists), and Ops.
