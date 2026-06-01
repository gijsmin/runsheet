# 06. DataLoaders, field resolvers, and read queries

Status: **not started**

## Spec Section

[0030 §API or Handler Changes](../../specs/0030-workspace-partners-and-partner-contacts.md)
(queries, `Partner.contacts`, authorization sequence), §UI Notes (Activity tab).

## Goal

Implement the read API: the `partners`/`partner` queries, the `Partner.contacts` field resolver
(DataLoader-backed), and the `partnerActivity` target feed — all behind workspace-scoped permission
checks and the ownership chain.

## Dependencies

- 03 (repos), 05 (generated types).

## Scope

- **Module scaffold** — `apps/api/src/modules/partners/{module.ts,resolvers.ts,mapper.ts,fields.ts}`
  mirroring `guestlists/`. `mapper.ts` maps DB rows (snake_case enums) → GraphQL parents
  (`toPartnerParent`, `toPartnerContactParent`); register the slices in `apps/api/src/modules/resolvers.ts`.
- **DataLoaders** — batch partner-by-id and contacts-by-partner-id (`listByPartnerIds`). Wire into
  the request-scoped loader registry like guestlists/custom-fields.
- **`Partner.contacts` field resolver** (`fields.ts`) — returns **all non-deleted contacts (active +
  archived)**, excludes soft-deleted, **ordered primary → active → archived** (then a stable
  secondary sort, e.g. name/created_at). Gated by **`partner.contacts.view`** (when the viewer lacks
  it, return `[]` / pause — match the per-field read-permission pattern from 0029). Default path uses
  the DataLoader; an optional `contacts(filter:)` arg may fall back to the repo (mirror
  `Guestlist.customFields`).
- **`queries/partners.ts`** — `partners(workspaceId, filter)`: `requireWorkspacePermission(ctx,
  workspaceId, "partner.view")`; bounded array; **default hides archived/deleted**; honors
  `status`, `includeArchived`, **`type`**, and **`search` = partner `name` + `email_domain` only**
  (contact search deferred — see Task 01).
- **`queries/partner.ts`** — `partner(id)`: resolve the partner, ownership-chain check (partner →
  workspace), `requireWorkspacePermission(partner.view)`. **Returns archived partners** (resolvable
  by id for historical references).
- **`queries/partner-activity.ts`** — `partnerActivity(partnerId, first, after)`: resolve partner →
  ownership-chain → `requireWorkspacePermission(ctx, workspaceId, "partner.view")` **and**
  `"partner.activity.view"`; read via a new repo helper
  **`ctx.repos.activityLog.listTargetFeed({ workspaceId, targetType: "partner", targetId: partnerId,
  first, after })`** using the existing `activity_log_target_created_idx` and the `ActivityConnection`
  cursor style (mirror 0029's `attendeeActivity`/`listTargetFeed`).

## Non-scope

- Mutations (Tasks 07/08); dashboard hooks (Task 09).
- Contact name/email search; any order/portal data.

## Implementation Notes

- Authorization sequence for every read: `requireAuth` → resolve the entity → ownership-chain check
  (contact → partner → workspace) → `requireWorkspacePermission(...)`. Non-members get `NOT_FOUND`
  (anti-enumeration); members missing a key get `FORBIDDEN`.
- `Partner.contacts` permission gating mirrors 0029's per-field read permissions (e.g.
  `attendee.notes.view`).
- The `listTargetFeed` helper lives on the existing `activity-log` repo
  (`packages/database/src/repositories/activity-log.repo.ts`); it is additive.

## Likely Files / Modules

- `apps/api/src/modules/partners/{module.ts,resolvers.ts,mapper.ts,fields.ts}`,
  `apps/api/src/modules/partners/queries/{partners.ts,partner.ts,partner-activity.ts}`.
- `apps/api/src/modules/resolvers.ts` (register slices).
- `packages/database/src/repositories/activity-log.repo.ts` (`listTargetFeed`).

## Acceptance Criteria

- [ ] `partners` list: workspace-scoped, default hides archived/deleted, honors
      `status`/`includeArchived`/`type`/`search` (name + email_domain).
- [ ] `partner(id)`: ownership-checked, gated `partner.view`, resolves archived partners.
- [ ] `Partner.contacts`: all non-deleted incl. archived, ordered primary→active→archived, gated
      `partner.contacts.view`, DataLoader-batched.
- [ ] `partnerActivity`: gated `partner.view` + `partner.activity.view`, via `listTargetFeed` on the
      target index, returns `ActivityConnection`.
- [ ] Non-members rejected with `NOT_FOUND`; ownership chain enforced; **no `requireEventPermission`
      anywhere**.

## Test Expectations

- [ ] Integration (Task 15): workspace isolation, non-member rejection, `partner.view` /
      `partner.contacts.view` / `partner.activity.view` enforcement, archived-resolvable-by-id,
      default-hides-archived, `type`/`status`/`search` filtering, contacts include archived.

## Validation

- [ ] `pnpm typecheck`
- [ ] `pnpm --filter @runsheet/api test:integration -- partners` (after Task 15)

## Permission / Security Notes

- All reads are workspace-scoped. `Partner.contacts` and `partnerActivity` carry their own read
  keys. Ownership chain: contact → `partner_id` → `workspace_id`, verified before the permission
  check.

## Activity Logging Notes

- Read-only; records no activity. `partnerActivity` surfaces rows recorded by Tasks 07/08.

## Handoff Notes

- Tasks 07/08 add mutations using this module's mapper/scaffold; Task 09 builds gql.tada documents
  for `partners`/`partner`/`Partner.contacts`/`partnerActivity`.
