# 08. Partner-contact mutations (create / update / archive / restore / set-primary)

Status: **not started**

## Spec Section

[0030 §API or Handler Changes](../../specs/0030-workspace-partners-and-partner-contacts.md),
§Validation Rules (`is_primary`), §State Transitions.

## Goal

Implement the five partner-contact mutations with the single-primary invariant enforced
transactionally, archived-parent rejection, the ownership chain, and safe activity recording.

## Dependencies

- 03 (repos + `clearPrimaryForPartner`), 04 (keys + activity wrappers), 05 (generated types).

## Scope

- **`contacts/mutations/create-partner-contact.ts`** — resolve partner → ownership-chain →
  `partner.contacts.create`; **`assertPartnerEditable(partner)`**; `parseInput(createPartnerContactInputSchema)`;
  in a transaction: **derive `workspace_id` from the partner** (never input), insert; if `isPrimary`,
  call `clearPrimaryForPartner(partnerId)` first; `recordPartnerContactCreated`.
- **`contacts/mutations/update-partner-contact.ts`** — resolve contact → partner → ownership-chain →
  `partner.contacts.update`; `assertPartnerEditable`; patch-style update; if the patch sets
  `isPrimary = true`, clear the previous primary in the same transaction; `recordPartnerContactUpdated`
  (bounded deltas + `{changed:true}` for free text).
- **`contacts/mutations/archive-partner-contact.ts`** — `partner.contacts.archive`;
  `assertPartnerEditable`; idempotent; sets `status=archived` + `archived_at`; **if the contact was
  the primary, also set `is_primary = false`** (keeps zero-primary valid and avoids a restore
  conflict); `recordPartnerContactArchived`.
- **`contacts/mutations/restore-partner-contact.ts`** — `partner.contacts.restore`;
  `assertPartnerEditable`; idempotent; sets `status=active`, clears `archived_at`; **does NOT
  auto-restore `is_primary`**; records `partner_contact.updated` with a `status` delta (no
  separate restore activity string is invented).
- **`contacts/mutations/set-primary-partner-contact.ts`** — `partner.contacts.update`;
  `assertPartnerEditable`; in a transaction: `clearPrimaryForPartner(partnerId)` then set this
  contact `is_primary=true` (the partial unique index is the backstop); the target contact must be
  active + non-deleted; `recordPartnerContactUpdated` with an `is_primary` `{from,to}` delta.

## Non-scope

- Partner-level mutations (Task 07); hard delete; order recipient selection / portal.

## Implementation Notes

- **Single-primary invariant**: every path that sets a primary (create-as-primary, update→primary,
  set-primary) wraps `clearPrimaryForPartner` + the set in one `ctx.db.transaction`. The partial
  unique index (Task 03) rejects a concurrent second active primary.
- **Zero-primary is allowed** (spec): archiving the primary leaves the partner with no primary until
  another is set; setting `is_primary=false` on archive makes a later restore safe.
- **Ownership chain**: contact → `partner_id` → `workspace_id`; verify the partner exists in the
  context workspace before the permission check. Never trust a caller-supplied `workspace_id`.
- All contact writes are rejected while the parent partner is archived (`assertPartnerEditable`).

## Likely Files / Modules

- `apps/api/src/modules/partners/contacts/mutations/{create,update,archive,restore,set-primary}-partner-contact.ts`.
- `apps/api/src/modules/partners/resolvers.ts`; reuse `helpers/assertions.ts` (Task 07).

## Acceptance Criteria

- [ ] Five mutations enforce the correct `partner.contacts.*` key and the ownership chain.
- [ ] `workspace_id` derived from the partner; cross-workspace injection impossible.
- [ ] Single-primary invariant: setting a new primary clears the previous in one transaction; the
      partial unique index rejects a concurrent second primary.
- [ ] Archiving the primary sets `is_primary=false`; restore does not auto-restore primary;
      zero-primary allowed.
- [ ] All contact writes rejected while the parent partner is archived; archive/restore idempotent.
- [ ] Contact restore records `partner_contact.updated` (status delta); no invented restore type.

## Test Expectations

- [ ] Integration (Task 15): contact create/update/archive/restore; single-primary clears previous;
      concurrent set-primary rejected by the index; archive-primary→`is_primary=false`,
      restore≠auto-primary; archived-parent rejection; ownership chain incl.
      `partner.contacts.restore`; cross-workspace `workspace_id` injection rejected; activity types +
      no raw PII.

## Validation

- [ ] `pnpm typecheck`
- [ ] `pnpm --filter @runsheet/api test:integration -- partners` (after Task 15)

## Permission / Security Notes

- Workspace-scoped only. The denormalized `workspace_id` is always derived from the partner; the
  partial unique index + the transaction together guarantee the single-primary invariant under
  concurrency.

## Activity Logging Notes

- Uses `recordPartnerContactCreated/Updated/Archived` (Task 04). `is_primary` records `{from,to}`;
  free-text fields record `{changed:true}`. Contact restore = `partner_contact.updated` status delta.

## Handoff Notes

- Task 09 builds the contact mutation hooks; Task 13 wires the contact management + set-primary UI.
