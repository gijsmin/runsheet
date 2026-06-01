# 15. Tests and manual / design QA

Status: **not started**

## Spec Section

[0030 §Test Plan](../../specs/0030-workspace-partners-and-partner-contacts.md).

## Goal

Cover every behavior in the spec Test Plan with backend unit + integration tests, dashboard
logic-only tests (incl. activity-label mapping and no-raw-PII assertions), and a manual / design-QA +
Storybook checklist.

## Dependencies

- 06, 07, 08 (backend behavior), 10–14 (dashboard surface).

## Scope

### Backend unit (`*.test.ts`)

- Partner `name`/`website`/`email_domain`/`phone` normalization (trim, lowercase domain, `@` strip,
  empty → null); `type`/`status` enum acceptance/rejection (all 10 types); contact `firstName`
  bounds + `email` validation when present; patch-style updates require ≥ 1 field;
  `assertPartnerEditable` (active passes, archived throws); primary-selection helper clears the
  previous primary.

### Backend integration (`*.integration.test.ts`, mirror `guestlists.integration.test.ts`)

- Partner create/update/archive/restore; **case-folded name uniqueness per workspace** (collision
  rejected); **same name allowed in a different workspace**; **workspace isolation** (no
  cross-workspace reads/writes; non-members → `NOT_FOUND`).
- Contact create/update/archive/restore; **single-primary invariant** (setting a new primary clears
  the previous; the partial unique index rejects a second concurrent primary); **archiving the
  primary clears `is_primary`; restore does not auto-restore primary**.
- **Archived-parent rejection**: `updatePartner` + all contact mutations + set-primary rejected on an
  archived partner (`INVALID_INPUT`); `restorePartner` then succeeds and edits work post-restore.
- Permission enforcement: each mutation rejected without its workspace-scoped key; `Partner.contacts`
  gated `partner.contacts.view`; `partnerActivity` gated `partner.view` + `partner.activity.view`;
  ownership chain (contact → partner → workspace) incl. `partner.contacts.restore`.
- **`workspace_id` cannot be cross-workspace-injected** on contact create/update.
- Archive/restore idempotency; default lists hide archived/deleted; **archived partner resolvable by
  id**; `type`/`status`/`search` (name + email_domain) filtering; `Partner.contacts` includes
  archived non-deleted.
- Activity rows recorded with the 7 correct types; **no `requireEventPermission` used**; **no
  `partner.*` key is event-eligible** (negative catalog test); **no raw name/email/notes/phone in
  activity metadata** (regex assertions over the recorded metadata).

### Dashboard logic-only (`*.test.ts`, no JSX/render)

- Partner-filter helper (active/archived/all + search + type, client-derived counts);
  primary-contact reducer (one primary or none); permission-affordance helper; route search/filter
  state; **activity-label mapping** (partner created/updated/archived/restored, primary-contact
  changed, contact added/updated/archived/restored).

### Manual / design QA + Storybook

- Stories + manual pass for: list, empty, filtered-empty, loading, **access-limited (static)**,
  create/edit partner (all 10 types), details, contacts (active/archived + set-primary), activity,
  archived/restore (read-only banner), and mobile drawer (focus return on both drawers). Verify
  against the `docs/designs/partners/` PNGs.

## Non-scope

- New product behavior; order/portal tests.

## Implementation Notes

- Use the shared integration helpers (`apps/api/test/helpers/*`) incl.
  `expectNoSensitiveActivityMetadata`; add explicit PII-value regex assertions on partner/contact
  metadata (the denylist only checks keys).
- Dashboard render-level coverage lives in Storybook stories, not `*.test.ts`.

## Likely Files / Modules

- `packages/validation/src/partners.test.ts`;
  `apps/api/src/modules/partners/**/*.integration.test.ts`,
  `apps/api/src/modules/partners/helpers/assertions.test.ts`;
  `apps/api/src/core/permissions/*.test.ts` (negative catalog test);
  `apps/dashboard/src/modules/partners/lib/*.test.ts`;
  `apps/dashboard/src/modules/partners/components/*.stories.tsx`.

## Acceptance Criteria

- [ ] Backend unit + integration tests cover every spec Test Plan bullet, incl. archived-parent
      rejection, single-primary concurrency, archive-primary/restore semantics, cross-workspace
      `workspace_id` injection, default-hide-archived, archived-resolvable-by-id, and the negative
      catalog test.
- [ ] Activity tests assert correct types **and** no raw PII values in metadata.
- [ ] Dashboard logic tests cover the filter helper, primary-contact reducer, permission helper,
      route state, and activity-label mapping.
- [ ] Manual/design QA checklist + Storybook stories cover all designed states.

## Test Expectations

- [ ] This task is the tests; it has no separate downstream test.

## Validation

- [ ] `pnpm test`
- [ ] `pnpm test:integration` (needs `TEST_DATABASE_URL`)
- [ ] `pnpm --filter @runsheet/dashboard test`

## Permission / Security Notes

- The integration suite is the authoritative proof of workspace isolation, the ownership chain,
  archived-parent enforcement, the single-primary invariant, and the no-PII-in-metadata rule.

## Activity Logging Notes

- Asserts the 7 activity types and the value-safe metadata discipline from Task 04.

## Handoff Notes

- Task 16 runs the full verification gate over the complete change set.
