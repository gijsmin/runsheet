# 03. Schema tables, migration, and repositories

Status: **not started**

## Spec Section

[0030 §Data Model Changes](../../specs/0030-workspace-partners-and-partner-contacts.md) (tables,
indexes, repositories), §State Transitions.

## Goal

Add the `partners` and `partner_contacts` tables (with the partial unique one-primary index),
generate the migration, and add the two repository factories — including the `clearPrimaryForPartner`
helper and batch lookups for DataLoaders. Land as two sub-PRs: **03a** (tables + migration +
re-exports), then **03b** (repos).

## Dependencies

- 02 (enums exist for `pgEnum` columns).

## Scope

### 03a — tables + migration

- **`packages/database/src/schema/partners.ts`** (`partners`): `id` (uuid pk), `workspace_id` (fk →
  `workspaces`, `onDelete: cascade`, ownership source), `name` (text), `type` (`partner_type`),
  `status` (`partner_status`, default `active`), `website` / `email_domain` / `phone` / `notes`
  (text, nullable), `created_by_user_id` / `updated_by_user_id` (fk → `users`, `onDelete: set
  null`), `archived_at` / `deleted_at` (nullable), `created_at`, `updated_at`.
  - Indexes: **unique case-folded name per workspace** —
    `uniqueIndex("partners_workspace_name_ci_unique").on(t.workspaceId, sql\`lower(${t.name})\`)`;
    listing index `(workspace_id, status, deleted_at)`.
- **`packages/database/src/schema/partner-contacts.ts`** (`partner_contacts`): `id` (uuid pk),
  `workspace_id` (denormalized; **derived from the partner**, integrity-checked), `partner_id` (fk →
  `partners`, `onDelete: cascade`, ownership source), `first_name` (text), `last_name` / `email` /
  `phone` / `role` / `notes` (text, nullable), `is_primary` (bool, default false), `status`
  (`partner_contact_status`, default `active`), `created_by_user_id` / `updated_by_user_id`,
  `archived_at` / `deleted_at` (nullable), `created_at`, `updated_at`.
  - Indexes: listing `(partner_id, status, deleted_at)`; **partial unique one-primary index** —
    `uniqueIndex("partner_contacts_one_primary").on(t.partnerId).where(sql\`${t.isPrimary} AND ${t.deletedAt} IS NULL AND ${t.status} = 'active'\`)`.
    **Reference the real partial-unique pattern in `schema/workspace-memberships.ts:47` and
    `schema/roles.ts:44/47` — NOT `files.ts` (which has no partial index, despite the spec's
    citation; see Task 01).** Use Drizzle column interpolation (`${t.col}`), not raw column strings.
- Export `$inferSelect`/`$inferInsert` types; re-export both tables from
  `packages/database/src/schema/index.ts`.
- Generate the migration via **`pnpm db:generate`** (never hand-write). Additive, no backfill.

### 03b — repositories

- **`packages/database/src/repositories/partners.repo.ts`** (factory, mirror `guestlists.repo.ts`):
  `create`, `findById`, `findByIds` (DataLoader batch), `findByWorkspaceAndNameCI` (case-folded
  lookup), `listByWorkspace` (filters: status / includeArchived / type / search [name +
  email_domain]; excludes `deleted_at` by default), `update`, `setStatus` (archive/restore). Detect
  unique violations via the existing `isUniqueViolation` helper.
- **`packages/database/src/repositories/partner-contacts.repo.ts`**: `create`, `findById`,
  `findByIds`, `listByPartnerId`, `listByPartnerIds` (DataLoader batch; **all non-deleted incl.
  archived**, ordered primary→active→archived), `update`, `setStatus`, `setPrimary`, and
  **`clearPrimaryForPartner(partnerId)`** (used inside the set-primary transaction).
  - **`workspace_id` is derived from the loaded partner**, never accepted from caller input.
- Register both in `packages/database/src/repositories/index.ts` (`Repositories` type +
  `createRepositories` factory) so they are reachable via `ctx.repos.partners` /
  `ctx.repos.partnerContacts`.

## Non-scope

- Resolvers / mutations (Tasks 06–08), permission/activity wiring (Task 04), the `activity_log`
  `listTargetFeed` helper (Task 06).
- Hard-delete repository methods as a product action (soft-delete columns exist for administrative
  use only).

## Implementation Notes

- The partial unique index is the **backstop** for the single-primary invariant; the set-primary
  transaction (Task 08) clears the previous primary first. The predicate only constrains
  active + non-deleted + primary rows, so an archived ex-primary never conflicts.
- Default list/batch queries **exclude `deleted_at`**; `listByWorkspace` hides archived unless
  `includeArchived`/`status` requests them. `findById` returns archived rows (resolvable by id).
- Keep repos data-access only (no permission/activity logic).

## Likely Files / Modules

- `packages/database/src/schema/partners.ts`, `.../schema/partner-contacts.ts`,
  `.../schema/index.ts`.
- `packages/database/src/repositories/partners.repo.ts`, `.../partner-contacts.repo.ts`,
  `.../repositories/index.ts`.
- Generated: `packages/database/drizzle/**` migration (produced by `pnpm db:generate`).

## Acceptance Criteria

- [ ] Both tables exist with the fields/indexes above; re-exported from `schema/index.ts`.
- [ ] Case-folded unique `(workspace_id, lower(name))`; partial unique one-primary index with the
      `isPrimary AND deletedAt IS NULL AND status = 'active'` predicate, referencing the real
      pattern (`workspace-memberships.ts`/`roles.ts`).
- [ ] Migration generated by `pnpm db:generate` (not hand-edited); `pnpm db:check` passes.
- [ ] Repo factories with batch `findByIds`/`listByPartnerIds` + `clearPrimaryForPartner`; registered
      in the repositories index.
- [ ] `partner_contacts.workspace_id` is derived from the partner inside the repo, never from caller
      input.
- [ ] Default list/batch queries exclude soft-deleted; `listByWorkspace` hides archived unless
      requested; `findById` returns archived rows.

## Test Expectations

- [ ] Integration coverage (Task 15): case-folded uniqueness per workspace; same name allowed in a
      different workspace; partial unique index rejects a second active primary; default lists hide
      archived/deleted; archived partner still found by id; `clearPrimaryForPartner` clears the
      previous primary.

## Validation

- [ ] `pnpm db:generate` then `pnpm db:check`
- [ ] `pnpm --filter @runsheet/database typecheck`
- [ ] `pnpm typecheck`

## Permission / Security Notes

- `workspace_id` denormalization integrity: a contact's `workspace_id` must always equal its
  partner's `workspace_id` (derived in the repo). This underpins the ownership chain enforced in
  Tasks 06–08 and the cross-workspace-injection test in Task 15.

## Activity Logging Notes

- None (repos are data-access only; activity is recorded by the mutation resolvers in Tasks 07/08).

## Handoff Notes

- Tasks 06–08 consume the repos; Task 06 adds an `activity_log` `listTargetFeed` helper for
  `partnerActivity`; Task 08 calls `clearPrimaryForPartner` inside the set-primary transaction.
