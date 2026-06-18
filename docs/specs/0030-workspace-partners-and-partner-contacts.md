# 0030 — Workspace Partners and Partner Contacts

## Status

shipped

The workspace partners + partner-contacts feature is live (the `apps/api/src/modules/partners`
module: CRUD, contacts, restore, partner activity, permissions, with integration tests).
Resolved decisions: the **broad partner-role matrix** is seeded as ratified, and the
single-primary-contact rule is **at most one, zero allowed, no auto-promote**. (This spec
is distinct from the held partner **orders** layer — 0032/WP-24.)

## Context

A partner is an external party (artist agency, crew company, supplier, sponsor,
press, security, hospitality, volunteer organization) that a workspace works with
across one or more events (`docs/product/vision.md` §"Partner";
`docs/domains/partners.md`). Partners are **workspace-level** records, reused
across events, and are a prerequisite for the partner-order loop
(`0032`/`0033`). No `partners` or `partner_contacts` table exists in
`packages/database/src/schema/` (confirmed absent), no partner SDL in
`apps/api/schema/`, and no partner module in `apps/api/src/modules/`.

This spec introduces workspace-scoped partner and partner-contact management
end-to-end. It has **no dependency on other unbuilt domains**, so it can ship in
parallel with Attendees (`0029`) and Templates (`0031`). Orders, the portal, and
order recipient snapshots are explicitly out of scope and owned by `0032`/`0033`.

## Goals

- New `partners` table scoped to a workspace, with `name`, `type`, `status`,
  contact metadata (`website`, `email_domain`, `phone`), `notes`, archive, and
  soft-delete.
- New `partner_contacts` table scoped to a partner, with name/email/phone/role,
  an `is_primary` marker, status, archive, and soft-delete.
- Workspace-scoped CRUD plus archive/restore for partners and contacts.
- Enforce a single primary contact per partner.
- Enforce workspace-scoped permissions; record partner/contact activity.
- A partners list + detail surface in the workspace dashboard.

## Non-Goals / Out of Scope

- **Orders, order recipient snapshots, and the portal.** The Order Contact Record
  (which snapshots `recipient_name`/`recipient_email`/`invite_sent_at` at send
  time) and the Order Portal Token belong to `0032`
  (`docs/domains/orders.md` §"Order Contact Record"/"Order Portal Token Record";
  `docs/domains/partners.md` §"Historical Snapshot Notes"). This spec does not
  reference orders.
- **Partner user accounts / login.** Partner contacts are not workspace members
  and do not authenticate (`docs/domains/partners.md` §"Partner Access").
- **Configurable partner types, partner tags, partner login** — future
  (`docs/domains/partners.md` §"Future").
- **Hard delete** (`partner.delete`, `partner.contacts.delete`) — administrative
  cleanup only, not an MVP product action; partners used in historical orders
  must not be hard-deleted.

## Product Docs Consulted

- `docs/product/mvp.md` (§"Partners", §"Roles, Permissions, and Event Memberships")
- `docs/product/core-flows.md` (Partner setup)
- `docs/product/vision.md` (§"Partner")

## Domain Docs Consulted

- `docs/domains/partners.md` (partner + contact records, type/status enums,
  invariants, permissions, activity)
- `docs/domains/users-roles-and-permissions.md` (workspace-scoped roles +
  permission evaluation)
- `docs/domains/activity.md` (canonical partner/partner-contact activity strings)
- `docs/ai/CONVENTIONS.md` (soft-delete, archive vs delete, permission naming)

## Decisions Applied

- **Workspace-scoped, not event-scoped.** Partners belong to exactly one
  workspace and are reused across events (`docs/domains/partners.md`
  §"Partner Invariants"). All authorization uses
  `requireWorkspacePermission(ctx, workspaceId, requiredKey)`
  (`apps/api/src/modules/workspaces/members/access.ts`), **not**
  `requireEventPermission`.
- **Partner record fields** follow `docs/domains/partners.md` §"Partner Record"
  verbatim: `id`, `workspace_id`, `name`, `type`, `status`, `website`,
  `email_domain`, `phone`, `notes`, `created_by_user_id`, `updated_by_user_id`,
  `archived_at`, `deleted_at`, `created_at`, `updated_at`.
- **Partner contact fields** follow §"Partner Contact Record" verbatim: `id`,
  `workspace_id`, `partner_id`, `first_name`, `last_name`, `email`, `phone`,
  `role`, `notes`, `is_primary`, `status`, `created_by_user_id`,
  `updated_by_user_id`, `archived_at`, `deleted_at`, `created_at`, `updated_at`.
  `workspace_id` is denormalized; `partner_id` is the ownership source.
- **Partner type is a fixed enum** (`docs/domains/partners.md` §"Partner Type"):
  `artist`, `agency`, `crew_company`, `supplier`, `sponsor`, `press`, `security`,
  `hospitality`, `volunteer_organization`, `other`. Workspace-configurable types
  are future.
- **Status is `active`/`archived`** for both partners and contacts
  (`docs/domains/partners.md` §"Partner Status"): "Inactive is not part of MVP."
  **Archive is distinct from delete** — archive sets `status = archived` +
  `archived_at` and hides the row from default lists while preserving historical
  references; soft-delete sets `deleted_at` (administrative only in MVP).
- **Exactly one primary contact per partner.** `docs/domains/partners.md` provides
  the `is_primary` boolean but does **not** literally state a one-primary
  invariant; this spec asserts it: at most one **active, non-deleted** contact per
  partner has `is_primary = true`, enforced in a transaction (setting a new
  primary clears the previous). (See Open Questions.)
- **Reusable across events; not hard-deleted when referenced.** Archived partners
  remain available for historical orders (`docs/domains/partners.md`
  §"Partner Reuse"). Hard delete is not an MVP product action.

## Data Model Changes

New enums (`packages/database/src/enums/partners.ts`, re-exported from
`enums/index.ts`; follow the `pgEnum` pattern in `enums/guestlists.ts`):

- `partner_type`: `artist`, `agency`, `crew_company`, `supplier`, `sponsor`,
  `press`, `security`, `hospitality`, `volunteer_organization`, `other`.
- `partner_status`: `active`, `archived`.
- `partner_contact_status`: `active`, `archived`.

New table `partners` (`packages/database/src/schema/partners.ts`):

- `id` (uuid pk), `workspace_id` (fk → workspaces, ownership source,
  `onDelete: cascade`), `name` (text), `type` (`partner_type`), `status`
  (`partner_status`, default `active`), `website` (text, nullable), `email_domain`
  (text, nullable), `phone` (text, nullable), `notes` (text, nullable),
  `created_by_user_id` / `updated_by_user_id` (fk → users, `onDelete: set null`),
  `archived_at` (nullable), `deleted_at` (nullable), `created_at`, `updated_at`.
- Constraints/indexes: unique `(workspace_id, lower(name))` (case-folded name
  uniqueness within a workspace, mirroring guestlist name uniqueness); index
  `(workspace_id, status, deleted_at)` for listing.

New table `partner_contacts` (`packages/database/src/schema/partner-contacts.ts`):

- `id` (uuid pk), `workspace_id` (denormalized), `partner_id` (fk → partners,
  ownership source, `onDelete: cascade`), `first_name` (text), `last_name` (text,
  nullable), `email` (text, nullable), `phone` (text, nullable), `role` (text,
  nullable), `notes` (text, nullable), `is_primary` (bool, default false),
  `status` (`partner_contact_status`, default `active`), `created_by_user_id` /
  `updated_by_user_id`, `archived_at` (nullable), `deleted_at` (nullable),
  `created_at`, `updated_at`.
- Constraints/indexes: index `(partner_id, status, deleted_at)`; a partial unique
  index enforcing **one primary per partner** among active, non-deleted contacts —
  `uniqueIndex("partner_contacts_one_primary").on(t.partnerId).where(sql\`${t.isPrimary} AND ${t.deletedAt} IS NULL AND ${t.status} = 'active'\`)`
  (partial-unique pattern per `packages/database/src/schema/files.ts`; use Drizzle
  column interpolation rather than raw column-name strings).

Repositories (`packages/database/src/repositories/`, factory + data-access only,
batch `listByWorkspace` / `listByPartnerIds` for DataLoaders, per
`guestlists.repo.ts`): `partners.repo.ts`, `partner-contacts.repo.ts` (incl. a
`clearPrimaryForPartner` helper used inside the set-primary transaction).
Re-export schema from `packages/database/src/schema/index.ts`. Migration via
`pnpm db:generate`.

`@runsheet/validation`: add Zod schemas (`createPartnerInputSchema`,
`updatePartnerInputSchema`, `createPartnerContactInputSchema`,
`updatePartnerContactInputSchema`) including `type`/`status` enum refinements and
email/website/phone normalization. (Partner permission keys are **workspace-scoped**
and live in the permission catalog, not `OPERATIONAL_EVENT_PERMISSION_KEYS`.)

## API or Handler Changes

New module `apps/api/src/modules/partners/` following the `guestlists/`/`items/`
layout (`module.ts`, `resolvers.ts` slice composer, `mapper.ts`, `fields.ts`,
`activity.ts`, `helpers/`, concern folder `contacts/`):

- Mutations (one per file): `mutations/create-partner.ts`, `update-partner.ts`,
  `archive-partner.ts`, `restore-partner.ts`; `contacts/mutations/create-partner-contact.ts`,
  `update-partner-contact.ts`, `archive-partner-contact.ts`,
  `restore-partner-contact.ts`, `set-primary-partner-contact.ts`.
- Queries: `partners(workspaceId, filter): [Partner!]!` (bounded list → plain
  array, like `guestlists`) and `partner(id): Partner`; contacts exposed as a
  `Partner.contacts` field resolved via DataLoader.
- All reads/writes via `ctx.repos.*`; the set-primary path and any multi-row write
  wrap in `ctx.db.transaction(async ({ repos }) => …)`.

SDL — new `apps/api/schema/partner.schema.graphql`:

- `type Partner` (id, name, type, status, website, emailDomain, phone, notes,
  contacts: [PartnerContact!]!, createdAt, updatedAt) and `type PartnerContact`
  (id, firstName, lastName, email, phone, role, notes, isPrimary, status,
  createdAt, updatedAt). `archived_at`/`deleted_at` are not exposed; `status` is.
- `enum PartnerType` (ARTIST, AGENCY, CREW_COMPANY, SUPPLIER, SPONSOR, PRESS,
  SECURITY, HOSPITALITY, VOLUNTEER_ORGANIZATION, OTHER); `enum PartnerStatus`
  (ACTIVE, ARCHIVED); `enum PartnerContactStatus` (ACTIVE, ARCHIVED).
- `input PartnersFilter` (`status: PartnerStatus`, `search: String`,
  `includeArchived: Boolean = false`); `Create/Update` inputs for partner +
  contact. Mutations **return the entity directly** (no payload wrapper); errors
  thrown as `ApiError`.
- Add `partners`/`partner` to `Query` and the mutations to `Mutation` in
  `root.schema.graphql`. Run `pnpm codegen`.

Authorization sequence (every resolver, mirroring the workspace-scoped guard in
`apps/api/src/modules/workspaces/`): `requireAuth` → resolve the partner/contact →
ownership-chain check (contact → partner → workspace) →
`requireWorkspacePermission(ctx, workspaceId, requiredKey)` →
`parseInput(zodSchema, input)` → mutate + `recordActivity` in the same
transaction.

## Permissions

New **workspace-scoped** keys (added to
`apps/api/src/core/permissions/permissions.constants.ts` under a new `partners`
category; NOT added to `OPERATIONAL_EVENT_PERMISSION_KEYS` since partners are not
event-scoped), based on `docs/domains/partners.md` §"Permissions" plus a
spec-owned contact restore key to match `restorePartnerContact`:

- `partner.view`, `partner.create`, `partner.update`, `partner.archive`,
  `partner.restore`
- `partner.contacts.view`, `partner.contacts.create`, `partner.contacts.update`,
  `partner.contacts.archive`, `partner.contacts.restore`
- `partner.activity.view`

`partner.delete` and `partner.contacts.delete` (hard delete) are **not** added as
MVP product permissions (administrative cleanup only).

Seeded workspace-role assignment (in `roles.constants.ts`):

- Workspace Owner / Admin: all partner keys through the catalog.
- Workspace Event Creator: `partner.view`, `partner.create`, `partner.update`,
  `partner.contacts.view/create/update/restore`, `partner.activity.view` (partners
  feed order setup) — confirm in review.
- Workspace Guestlist Manager / Check-in Staff / Viewer: `partner.view` +
  `partner.contacts.view` at most (Viewer: read-only) — confirm in review.

Activity visibility uses `partner.activity.view` plus the existing workspace
activity feed (`docs/domains/activity.md`).

## Activity Log

New canonical activity types (added to `apps/api/src/core/activity/types.ts`;
strings from `docs/domains/activity.md` §"Partner Activity", currently marked
"future — none recorded in MVP" because the doc predates this spec — **0030 is the
spec that activates them**):

- `partner.created`, `partner.updated`, `partner.archived`, `partner.restored`
- `partner_contact.created`, `partner_contact.updated`, `partner_contact.archived`

Recorded via `core/activity/record.ts` inside the mutation transaction, with
domain wrappers in `apps/api/src/modules/partners/activity.ts`. Target type
`partner` (target id = partner id; contact events reference the partner with the
contact id in metadata). Metadata uses `{ field: { from, to } }` deltas for
bounded fields (`type`, `status`, `is_primary`); free-text `name`, `email`,
`notes`, `phone` are recorded as `{ field: { changed: true } }`, never their raw
values. `partner_contact.archived` corresponds to the product archive/soft-remove
action. `partner_contact.removed` remains reserved for future administrative
removal and is **not** emitted by this MVP spec. Contact restore records
`partner_contact.updated` with a status delta; no extra contact-restore activity
string is invented. The
`core/activity/metadata.ts` denylist is relied upon.

## File Handling, If Relevant

- None. Partners and contacts hold no files in MVP.

## Token/Code Handling, If Relevant

- None. The partner-order portal token is owned by `0032`/`0033`, not this spec.

## Validation Rules

- Partner `name`: required, trimmed, 1–120 chars, case-folded unique per
  workspace.
- `type`: one of the ten enum values.
- `website`: optional, trimmed, normalized URL; `email_domain`: optional, trimmed
  lowercase domain; `phone`: optional, trimmed; `notes`: optional, trimmed
  (≤ 2000 chars). Empty/whitespace normalizes to null.
- Contact `first_name`: required, trimmed, 1–80 chars; `last_name`/`role`/`email`/
  `phone`/`notes`: optional, trimmed; `email` validated as email when present.
- `is_primary`: setting a contact primary clears `is_primary` on the partner's
  other active, non-deleted contacts in the same transaction; the partial unique
  index is the backstop. Archiving or soft-removing the current primary leaves the
  partner with no primary until another is set (allowed).
- `UpdatePartnerInput` / `UpdatePartnerContactInput` are patch-style: omitted
  fields unchanged; nullable fields cleared with explicit null.
- All uniqueness/ownership enforced server-side at the DB constraint + resolver
  level.

## State Transitions

- Partner: `active → archived` (`archivePartner`), `archived → active`
  (`restorePartner`). Archive/restore are idempotent (archiving an archived
  partner returns the row, records no duplicate activity). Soft-delete via
  `deleted_at` is administrative, not a product action.
- Partner contact: `active → archived` (`archivePartnerContact`,
  `partner.contacts.archive`), `archived → active` (`restorePartnerContact`,
  `partner.contacts.restore`); `set_primary` toggles `is_primary`
  (single-primary invariant enforced).
- Archived partners are hidden from default lists but remain resolvable for
  historical order references (preserved for `0032`).

## UI Notes

- **Workspace-scoped** surface mounted under
  `apps/dashboard/src/routes/_app/$workspaceSlug/partners/...`, using the
  members/roles route pattern (optional drawer/detail/tab segments:
  `{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}.tsx`). Add a
  `partners` workspace nav entry; `staticData.routeShell` `surface: "workspace"`.
- Use the **DataTable + drawer** pattern from
  `apps/dashboard/src/modules/workspaces/members/components/members-list-view.tsx`
  / `member-detail-drawer.tsx`. Partner list: rows show name, type, status
  badge, contact count, overflow menu; search + active/archived/all filter tabs
  via `WorkspaceListSearchAndTabs`; loading / empty / filtered-empty / error via
  `DataTable.EmptyState` / `DataTable.ErrorState`.
- Archive uses `DropdownMenuItem variant="destructive"`; restore is neutral
  (pattern: `guestlist-more-actions-menu.tsx`), gated by `partner.archive`/
  `partner.restore`.
- Partner detail drawer tabs (`DrawerTabLink`): **Details** (name, type, website,
  email domain, phone, notes), **Contacts** (sub-list with add/edit/archive +
  a primary-contact selector; create/edit uses a nested contact drawer with the
  fields first name, last name, email, phone, role, notes, and is-primary;
  setting primary is a state change, not destructive), **Activity**.
- Permission-aware affordances; when the viewer lacks `partner.view`, show an
  access-limited state (not an empty list) and pause queries. Mutations via module
  `api/` hooks (`apps/dashboard/src/modules/partners/api/`) with documents under
  `apps/dashboard/src/graphql/`; failures via `toast.error`. i18n keys only;
  design-system tokens only. Orders/portal must not leak into this surface.
- Mobile/accessibility: `WorkspaceDetailLayout` uses its mobile list/detail swap;
  partner and contact drawers trap focus and return it to the opener; archive
  confirmations are keyboard reachable; restore/read-only states use disabled
  affordances with labels; `DrawerTabLink` exposes current-tab ARIA state.

## Test Plan

- Backend unit (`*.test.ts`): name/website/email-domain normalization; primary-
  contact selection helper (clears previous primary); type/status enum validation.
- Backend integration (`*.integration.test.ts`):
  - Partner create/update/archive/restore with case-folded name uniqueness per
    workspace (collisions rejected); workspace isolation (same name allowed in a
    different workspace; never cross-workspace reads/writes).
  - Contact create/update/archive/restore; **single-primary invariant** — setting
    a new primary clears the previous; the partial unique index rejects a second
    concurrent primary.
  - Permission enforcement: each mutation rejected without the required
    workspace-scoped key; non-members rejected; ownership chain (contact → partner
    → workspace) verified, including `partner.contacts.restore` for contact
    restore.
  - Archive/restore idempotency; soft-deleted/archived rows excluded from default
    lists; archived partner still resolvable by id (for future order references).
  - Activity rows recorded with correct types and **no raw free-text/secret
    metadata**.
- Dashboard logic-only (`*.test.ts`): primary-contact reducer; partner-filter
  helper. No JSX/render tests.
- Manual: create partners per type; archive/restore; add contacts and switch the
  primary; verify single-primary behavior; access-denied state without
  `partner.view`; loading/empty/filtered/error states.

## Open Questions

- **Single-primary invariant.** `docs/domains/partners.md` provides `is_primary`
  but does not literally require exactly one primary. This spec asserts "at most
  one active primary, set-primary clears the previous." Confirm whether a partner
  with contacts must always have a primary (this spec allows zero after archiving
  the current primary).
- **Seeded role breadth.** Which non-Owner/Admin workspace roles receive
  partner write keys (e.g. Event Creator). Confirm assignments above.
- **Domain permission sync.** This spec adds the contact-level restore action and
  `partner.contacts.restore` key because `restorePartnerContact` remains in scope;
  sync `docs/domains/partners.md` before task planning so the domain permission
  list no longer omits it.

## Rollout/Migration Notes

- New tables + enums via `pnpm db:generate`; additive, no backfill. Re-export from
  `packages/database/src/schema/index.ts` and `enums/index.ts` before generating.
- New **workspace-scoped** permission keys: extend the catalog (new `partners`
  category) and assign to seeded workspace roles; add to the dashboard
  role-permission editor allowlist. (Not added to
  `OPERATIONAL_EVENT_PERMISSION_KEYS`.)
- New activity types: extend `activityTypeValues`; verify the metadata denylist
  still passes.
- Run `pnpm codegen`, `pnpm typecheck`, `pnpm test` + `pnpm test:integration`
  (needs `TEST_DATABASE_URL`), and `pnpm verify` before shipping.
- No plan-limit gate (partners are not a metered resource;
  `packages/billing/src/plan-catalog.ts` has no partner count limit — only
  `partner_orders_per_event`, which is `0032`'s concern).
- Independent of `0029`/`0031`; can ship in parallel. `0032` consumes partners +
  contacts (read) and introduces the Order Contact Record snapshots.
