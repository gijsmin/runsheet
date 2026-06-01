# 01. Implementation readiness and scope decisions

Status: **not started**

## Spec Section

[0030 §Decisions Applied](../../specs/0030-workspace-partners-and-partner-contacts.md),
§Permissions, §Activity Log, §Validation Rules, §UI Notes, §Open Questions.

## Goal

Record the implementation-affecting **assumptions and recommended defaults** that the downstream
tasks depend on, so the implementer never has to make a product, security, or design decision
mid-build. Spec `0030` is still `draft`, so these are framed as **assumptions to confirm**, not
resolved decisions. This is the readiness/decision gate for 0030.

## Dependencies

- None (first task).

## Scope

This task produces written decisions/notes inside this task file only. Capture each decision with a
recommended default and the task(s) it gates:

- **Seeded role breadth (gates Task 04).** Current seeding (`apps/api/src/core/permissions/roles.constants.ts`)
  is conservative: **Owner = all keys; Admin = all keys except 6** (`workspace.roles.*`,
  `workspace.deactivate`, `workspace.restore`, `workspace.billing.*`); every other workspace role
  gets **only** `workspace.view` (Event Creator also `event.create`). Recommended default: **add the
  11 `partner.*` keys to the catalog only** — Owner + Admin then receive them automatically; grant
  **no** partner keys to Event Creator / Guestlist Manager / Check-in Staff / Viewer unless a human
  explicitly approves here. (The spec's tentative "Event Creator gets partner write keys" matrix is
  a departure from the conservative baseline and must be an explicit decision, not a silent grant.)
- **Search scope (gates Task 06/10).** `docs/domains/partners.md` §"Searching and Filtering" lists
  search by partner name, contact name, and contact email; the spec/design say name + domain.
  Recommended default: **partner `name` + `email_domain` only** for MVP; contact name/email search
  deferred unless product approves.
- **Activity tab data source (gates Task 05/06/12).** Today only `workspaceActivity` exists (no
  target filter); 0029 set the precedent of `attendeeActivity` + a repo `listTargetFeed`.
  Recommended default: **add `partnerActivity(partnerId, first, after): ActivityConnection!`** gated
  by `partner.view` + `partner.activity.view`. The actor enum stays `["user","system"]`.
- **`Partner.contacts` archived visibility (gates Task 06/13).** The Contacts design shows active +
  archived contacts together. Recommended default: `Partner.contacts` returns **all non-deleted
  contacts (active + archived)**, ordered primary→active→archived, gated by `partner.contacts.view`;
  the UI groups active vs archived. (An optional `contacts(filter:)` arg, mirroring
  `Guestlist.customFields`, is permitted but not required.)
- **Primary-contact archive/restore semantics (gates Task 08).** Recommended default: archiving the
  current primary sets `is_primary = false`; restoring a contact does **not** auto-restore primary.
  This keeps zero-primary valid and prevents a partial-unique-index conflict on restore.
- **Archived-parent writes (gates Task 07/08).** Recommended default: the backend rejects all writes
  on an archived partner — `updatePartner`, contact create/update/archive/restore, set-primary —
  with `INVALID_INPUT "Partner is archived"`, allowing only `restorePartner` (mirror
  `assertEventEditable`). Drives the "can't be edited until restored" design state.
- **Access-limited "Request access" (gates Task 10/14).** No `requestAccess` workflow exists; the
  existing pattern is static read-only messaging (`event-members-view.tsx`). Recommended default:
  render the access-limited state as **static guidance**; the design's "Request access" button is a
  deferred product decision — do **not** invent a mutation/notification/queue.
- **Type filter (resolved — user-approved).** Add `type: PartnerType` to `PartnersFilter` and filter
  server-side. This is the one sanctioned deviation from the spec's listed filter fields.
- **Type picker values (gates Task 02/11).** The `create-partner.png` mockup shows ~8 type badges
  (omits Artist, Volunteer Organization). The enum and picker must include **all 10** values; the
  mockup is illustrative for this control.
- **List-tab counts (gates Task 10).** Fetch the bounded list with `includeArchived: true` + current
  `search`/`type`, then derive Active/Archived/All counts and filter the visible rows client-side.

Record the **scope exclusions** the designs/spec forbid: orders, order recipient snapshots, order
portal, portal tokens, partner login/accounts, the partner-contact actor type, configurable partner
types, partner tags, hard delete as a product action, event-scoped permissions /
`requireEventPermission` / event-membership checks, file upload, plan-limit enforcement.

Record the **two spec inaccuracies to flag** (do **not** edit the spec here; flag for the separate
spec-sync step):

- Spec §Data Model cites `packages/database/src/schema/files.ts` for the partial-unique pattern, but
  `files.ts` has **no** partial unique index. Use `workspace-memberships.ts:47` / `roles.ts:44` as
  the real reference.
- Spec §Activity describes activity visibility via "the existing workspace activity feed", but the
  designed per-partner Activity tab needs a target-filtered `partnerActivity` query.

Confirm the **verified UI architecture** the surface must use: `WorkspaceDetailLayout` (list+detail
container) + `WorkspacePaneBody/Footer/Topbar` + `DataTable` (+ `DataTable.EmptyState`/`ErrorState`/
`Skeleton`) + `WorkspaceListSearchAndTabs` + `DrawerTabLink`, mirroring
`apps/dashboard/src/modules/workspaces/members/` and `.../roles/`. The `partners` sidebar nav entry
(`sidebar-nav.tsx:72`) and `WorkspaceSection` (`route-shell/types.ts:6`) already exist; the new
route replaces the `$.tsx` splat placeholder.

## Non-scope

- **Any code.**
- **Any edit to the spec or domain docs.** Promoting `0030` `draft → approved`, syncing
  `docs/domains/partners.md` (adding `partner.contacts.restore`, correcting the `files.ts`
  reference), and documenting the `partnerActivity` query are a **separate, human-approved step
  outside this task plan** and must not be performed as part of executing this task.

## Implementation Notes

- Treat this as the readiness gate: a human reviewer confirms the recommended defaults (or overrides
  them) before Task 02 begins. Until then, the defaults here are what the downstream task files
  assume.
- Where a decision changes a downstream task, this file is the single source the implementer cites.

## Likely Files / Modules

- This task file only. No repository code or docs are changed.

## Acceptance Criteria

- [ ] All decisions above recorded with a recommended default and the task(s) they gate.
- [ ] Scope exclusions recorded (orders/portal/tokens/login/actor type/configurable types/tags/hard
      delete/event-scoped perms/file upload/plan limits).
- [ ] The two spec inaccuracies (`files.ts` reference; `partnerActivity` not in the spec) recorded
      as items to flag for the separate spec-sync step.
- [ ] Verified UI architecture (WorkspaceDetailLayout + WorkspacePane* + DataTable +
      WorkspaceListSearchAndTabs + DrawerTabLink; nav/section already registered) confirmed.
- [ ] Reviewer has confirmed (or overridden) the recommended defaults — especially seeded-role
      breadth and search scope.
- [ ] No spec, domain-doc, or code files changed by this task.

## Test Expectations

- None (decisions/documentation only).

## Validation

- Manual review of this file by a human; no commands.

## Permission / Security Notes

- Confirms the **workspace-scoped** authorization model (`requireWorkspacePermission`, never
  `requireEventPermission`), the conservative seeded-role default (Owner/Admin only), and the
  ownership chain contact → partner → workspace that Tasks 06/07/08 enforce. No enforcement here.

## Activity Logging Notes

- Confirms the 7 activity types, the actor-enum-unchanged decision, and the **value-level**
  no-free-text/PII metadata rule that Task 04 implements. No activity is recorded here.

## Handoff Notes

- Task 02 reads the enum + type-picker decisions; Task 04 reads the seeded-role + activity-metadata
  decisions; Tasks 05/06 read the `partnerActivity` + search-scope + contacts-visibility decisions;
  Tasks 07/08 read the archived-parent + primary archive/restore decisions; Tasks 10/14 read the
  access-limited + list-counts decisions.
