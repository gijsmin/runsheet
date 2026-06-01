# 07. Partner mutations (create / update / archive / restore)

Status: **not started**

## Spec Section

[0030 §API or Handler Changes](../../specs/0030-workspace-partners-and-partner-contacts.md)
(mutations, authorization sequence), §State Transitions, §Validation Rules.

## Goal

Implement the four partner mutations with workspace-scoped authorization, validation, transactional
activity recording, idempotent archive/restore, and **archived-parent read-only enforcement**.

## Dependencies

- 03 (repos), 04 (permission keys + activity wrappers), 05 (generated types).

## Scope

- **`mutations/create-partner.ts`** — `requireWorkspacePermission(ctx, workspaceId,
  "partner.create")`; `parseInput(createPartnerInputSchema, input)`; in a transaction: insert via
  `repos.partners.create` (case-folded uniqueness enforced by the index → map the unique violation
  to a friendly `ApiError`), set `created_by/updated_by`, `recordPartnerCreated`. Return the entity.
- **`mutations/update-partner.ts`** — resolve partner → ownership-chain → `partner.update`;
  **`assertPartnerEditable(partner)`** (reject if `status = archived` → `INVALID_INPUT "Partner is
  archived"`); `parseInput(updatePartnerInputSchema, input)` (patch-style); transaction: update +
  `recordPartnerUpdated` with **bounded deltas only** (`type`/`status` as `{from,to}`; `name`/
  `website`/`email_domain`/`phone`/`notes` as `{changed:true}`).
- **`mutations/archive-partner.ts`** — `partner.archive`; **idempotent** (archiving an archived
  partner returns the row, records no duplicate activity); sets `status=archived` + `archived_at`;
  `recordPartnerArchived`.
- **`mutations/restore-partner.ts`** — `partner.restore`; idempotent; sets `status=active`, clears
  `archived_at`; `recordPartnerRestored`. **Restore is the only mutation allowed on an archived
  partner.**
- **`helpers/assertions.ts`** — `assertPartnerEditable(partner)` mirroring
  `apps/api/src/modules/events/helpers/assertions.ts` `assertEventEditable` (type-narrows to a
  non-archived partner; throws `INVALID_INPUT`). Add a `requireEditablePartnerAccess` helper if it
  reduces duplication across Tasks 07/08.
- Compose all in `resolvers.ts`; register in the module.

## Non-scope

- Contact mutations (Task 08); hard delete; any order/portal action.

## Implementation Notes

- Authorization sequence: `requireAuth` → resolve + ownership-chain → `requireWorkspacePermission`
  → `assertPartnerEditable` (where applicable) → `parseInput` → transaction (mutate +
  `recordActivity`). All multi-row writes use `ctx.db.transaction(async ({ repos }) => …)`.
- Idempotent archive/restore: check current status and return early (no duplicate activity), matching
  `archive-guestlist.ts`/`archive-custom-field.ts`.
- Activity metadata is **value-safe** (Task 04 rule).

## Likely Files / Modules

- `apps/api/src/modules/partners/mutations/{create-partner,update-partner,archive-partner,restore-partner}.ts`.
- `apps/api/src/modules/partners/helpers/assertions.ts` (+ `assertions.test.ts`, see Task 15).
- `apps/api/src/modules/partners/resolvers.ts`.

## Acceptance Criteria

- [ ] Four mutations enforce the correct `partner.*` key and the ownership chain; non-members get
      `NOT_FOUND`.
- [ ] `updatePartner` rejected on an archived partner (`INVALID_INPUT "Partner is archived"`); only
      `restorePartner` works while archived.
- [ ] Create enforces case-folded uniqueness per workspace (friendly error on collision).
- [ ] Archive/restore are idempotent and record no duplicate activity.
- [ ] Activity recorded with correct types; metadata uses `{from,to}` only for bounded fields and
      `{changed:true}` for free text.

## Test Expectations

- [ ] Integration (Task 15): create/update/archive/restore happy paths; permission rejection per
      key; archived-parent rejection + restore-then-edit works; uniqueness collision; workspace
      isolation; idempotency; activity rows + no raw PII.
- [ ] Unit (Task 15): `assertPartnerEditable` (active passes, archived throws).

## Validation

- [ ] `pnpm typecheck`
- [ ] `pnpm --filter @runsheet/api test:integration -- partners` (after Task 15)

## Permission / Security Notes

- Workspace-scoped only (`requireWorkspacePermission`); **no `requireEventPermission`**. Ownership
  chain partner → workspace verified before the permission check.

## Activity Logging Notes

- Uses the Task 04 wrappers (`recordPartnerCreated/Updated/Archived/Restored`) inside the mutation
  transaction; safe metadata only.

## Handoff Notes

- Task 08 reuses `assertPartnerEditable`/`requireEditablePartnerAccess`; Task 09 builds the
  dashboard mutation hooks.
