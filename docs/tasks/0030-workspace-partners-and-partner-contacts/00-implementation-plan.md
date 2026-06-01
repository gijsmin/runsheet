# 0030 Workspace Partners — Implementation Plan (Task 0)

Working plan for implementing `docs/specs/0030-workspace-partners-and-partner-contacts.md`.
Derived from the spec + `docs/dev/operating-manual.md` + a pattern survey of the
`guestlists`/`items`/`workspaces.members` modules. File paths are concrete and
mirror existing conventions. **No codebase pattern conflicts with the spec** — the
spec's three Open Questions are resolved by the task brief (single-primary = "at
most one active primary, archiving the primary leaves none"; seeded role breadth as
listed; add `partner.contacts.restore`).

## Conventions confirmed (source: code + operating manual)

- Enums in `packages/database/src/enums/<domain>.ts` as `xValues` const + `X` union;
  `pgEnum` lives in the schema file. Re-export from `enums/index.ts`.
- Tables: `uuid().defaultRandom().primaryKey()`, FK via `.references((): AnyPgColumn => …, { onDelete })`,
  `status` enum `.notNull().default("active")`, nullable `archivedAt`/`deletedAt`,
  `createdAt`/`updatedAt` `defaultNow().notNull()`. Indexes in the `(t) => [...]` callback.
  Inferred `X`/`NewX` types exported beside the table.
- Partial unique index uses **Drizzle column interpolation**: `.where(sql\`${t.col} …\`)`.
- Case-folded unique: `uniqueIndex(name).on(t.workspaceId, sql\`lower(${t.name})\`)`.
- Repos: `export const createXRepository = (db: DbClient) => ({...})` + `export type XRepository = ReturnType<…>`;
  `throwRepoInvariant("x","method","insert returned no rows")` for single-row writes;
  `.then(([row]) => row ?? null)` for nullable reads; data-access only.
- Unique-violation → friendly error happens **in the mutation** via `isUniqueViolation`/`mapPostgresError`
  from `apps/api/src/core/db/errors.ts`, not in the repo.
- Resolvers: `requireAuth` → resolve ownership → `requireWorkspacePermission(ctx, workspaceId, "key")`
  (from `apps/api/src/modules/workspaces/members/access.ts`) → `parseInput(schema, input)`
  (from `apps/api/src/core/errors/validation.ts`) → `ctx.db.transaction(async ({ repos }) => { …; recordActivity })`.
  Mutations return the **mapped entity directly** (no payload wrapper).
- GraphQL: each domain file uses `extend type Query`/`extend type Mutation` (so
  **`root.schema.graphql` is NOT edited** — reduces conflict with the Attendees worktree,
  and matches `guestlist.schema.graphql`). GraphQL enums are UPPERCASE; validation
  schemas accept UPPERCASE and `.transform()` to lowercase persisted values.
- `@runsheet/validation` must NOT import `@runsheet/database`; it redeclares literal enum unions.
- Activity: domain wrapper in `modules/partners/activity.ts` → `recordActivity(repos, …)`.
  **targetType = "partner"** for both partner and contact events (contact events put `contactId`
  in metadata). Bounded fields → `{ field: { from, to } }`; free-text (name/email/phone/notes)
  → `{ field: { changed: true } }`. Denylist enforced by `assertSafeActivityMetadata`.

## Shared files touched (Attendees-worktree conflict watch — all edits additive & partner-namespaced)

- `packages/database/src/enums/index.ts`
- `packages/database/src/schema/index.ts`
- `packages/database/src/repositories/index.ts`
- `packages/database/migrations/**` (generated; never hand-edited)
- `apps/api/src/core/permissions/permissions.constants.ts` (new `partners` category)
- `apps/api/src/core/permissions/roles.constants.ts`
- `apps/api/src/core/activity/types.ts`
- `apps/api/src/core/graphql/loaders/index.ts` + `loaders/types.ts`
- `apps/api/src/modules/resolvers.ts`
- `apps/api/generated/**`, `apps/dashboard/graphql-env.d.ts`, `apps/dashboard/src/routeTree.gen.ts` (generated)
- `packages/validation/src/index.ts`
- dashboard workspace nav source + `packages/i18n` partner keys

## Per-task file inventory

### Task 1 — DB enums, schema, migration
- NEW `packages/database/src/enums/partners.ts` — `partnerTypeValues` (10), `partnerStatusValues`, `partnerContactStatusValues` + unions.
- NEW `packages/database/src/schema/partners.ts` — `partnerTypeEnum`/`partnerStatusEnum` pgEnums, `partners` table; indexes: `uniqueIndex partners_workspace_name_ci_unique (workspaceId, lower(name))`, `index partners_workspace_status_deleted_idx (workspaceId, status, deletedAt)`; `Partner`/`NewPartner`.
- NEW `packages/database/src/schema/partner-contacts.ts` — `partnerContactStatusEnum`, `partner_contacts` table; indexes: `index partner_contacts_partner_status_deleted_idx (partnerId, status, deletedAt)`, partial `uniqueIndex partner_contacts_one_primary .on(t.partnerId).where(sql\`${t.isPrimary} AND ${t.deletedAt} IS NULL AND ${t.status} = 'active'\`)`; `PartnerContact`/`NewPartnerContact`.
- EDIT `enums/index.ts`, `schema/index.ts`. Run `pnpm db:generate` → `0021_*.sql`. Validate `pnpm db:check`, inspect additive migration.

### Task 2 — Repositories
- NEW `packages/database/src/repositories/partners.repo.ts` — create, findById (nullable, archived still returned, deleted excluded), update, setStatus (archive/restore), listByWorkspace ({status, search, includeArchived/includeDeleted}), findByIds.
- NEW `packages/database/src/repositories/partner-contacts.repo.ts` — create, findById, update, setStatus, listByPartnerId, listByPartnerIds (loader batch, deleted excluded, active+archived), clearPrimaryForPartner, setPrimary helper.
- EDIT `repositories/index.ts` (imports, `Repositories` type, `createRepositories`, input-type re-exports).

### Task 3 — Validation
- NEW `packages/validation/src/partners.ts` — `partnerTypeInputSchema`/status schemas; `createPartnerInputSchema`, `updatePartnerInputSchema`, `createPartnerContactInputSchema`, `updatePartnerContactInputSchema`; normalization (trim→null, website URL, lowercase email_domain, email when present, notes ≤2000, name 1–120, first_name 1–80).
- NEW `packages/validation/src/partners.test.ts`. EDIT `packages/validation/src/index.ts`.

### Task 4 — Permissions, roles, activity types
- EDIT `permissions.constants.ts` (new `partners` category + 11 keys), `roles.constants.ts` (Owner/Admin all; Event Creator subset; GM/Check-in/Viewer view+contacts.view), `activity/types.ts` (7 types). Tests: mirror `permissions.constants.test.ts`, `activity/types.test.ts`. Confirm partner keys NOT in `OPERATIONAL_EVENT_PERMISSION_KEYS`.

### Task 5 — GraphQL SDL + codegen
- NEW `apps/api/schema/partner.schema.graphql` — `Partner`, `PartnerContact`, `PartnerType`, `PartnerStatus`, `PartnerContactStatus`, `PartnersFilter`, create/update inputs, `extend type Query`/`extend type Mutation`. Mutations return entity directly. Run `pnpm codegen`; `pnpm typecheck`.

### Task 6 — API module
- NEW `apps/api/src/modules/partners/` mirroring `guestlists/`: `module.ts`, `resolvers.ts`, `mapper.ts`, `fields.ts` (`Partner.contacts` via loader, gated by `partner.contacts.view`), `activity.ts`, `helpers/access.ts`, `helpers/uniqueness.ts`, `queries/partners.ts`, `queries/partner.ts`, `mutations/{create,update,archive,restore}-partner.ts`, `contacts/mapper.ts`, `contacts/fields.ts`, `contacts/mutations/{create,update,archive,restore,set-primary}-partner-contact.ts`.
- NEW loader `apps/api/src/core/graphql/loaders/partners.ts` (`contactsByPartnerId`); EDIT `loaders/index.ts`, `loaders/types.ts`, `modules/resolvers.ts`.
- Integration tests `apps/api/src/modules/partners/partners.integration.test.ts` covering the spec Test Plan (uniqueness, isolation, single-primary, permissions/ownership, idempotency, default-list exclusion, archived-by-id, activity-no-free-text).

### Task 7 — Dashboard GraphQL docs + hooks
- NEW `apps/dashboard/src/graphql/{fragments,queries,mutations}/partner*.ts`; NEW `apps/dashboard/src/modules/partners/api/use-*.ts` (11 hooks, pause on missing perms, `toast.error`). `pnpm codegen`.

### Task 8 — Route + nav
- NEW `apps/dashboard/src/routes/_app/$workspaceSlug/partners/…` (route shell + optional drawer/detail/tab segments, mirroring members). EDIT workspace nav. `pnpm codegen` (routeTree).

### Tasks 9–13 — Dashboard UI (list, detail drawer, forms, contacts, permission/edge states)
- NEW `apps/dashboard/src/modules/partners/{components,forms,helpers,constants.ts,types.ts}` + `*.stories.tsx`. Pattern survey + design-image comparison done just-in-time at Task 7/9. i18n keys in `packages/i18n`.

### Task 14 — Final verification
- `pnpm verify` (or `verify:fast` + targeted DB tests), `pnpm codegen:check`, Storybook validation via `runsheet-storybook-mcp`, design-image comparison.

## Validation & commit cadence
Each task: implement → typecheck/test (+ Storybook/visual where UI) → inspect `git diff` (no attendee files, no stray generated drift) → commit with the brief's message. Backend tasks (1–6) gate on `pnpm verify:fast` + package typecheck + (where DB available) integration tests; UI tasks add Storybook + design-image checks.
