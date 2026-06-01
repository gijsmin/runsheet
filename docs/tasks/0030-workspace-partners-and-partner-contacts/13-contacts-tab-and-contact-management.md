# 13. Contacts tab and contact management (incl. set-primary)

Status: **not started**

## Spec Section

[0030 §UI Notes](../../specs/0030-workspace-partners-and-partner-contacts.md) (Contacts tab,
nested contact drawer, primary selector).

## Goal

Add the Contacts tab with active/archived sections and the contact create/edit/archive/restore +
set-primary management, using a nested contact drawer.

## Design Reference

- `docs/designs/partners/partners-contacts.png` — Contacts tab: "CONTACTS · N ACTIVE" + "Add
  contact"; per-contact cards (avatar, name, **Primary** badge, role, email, phone, overflow menu);
  separate **ARCHIVED** section with restore; archive-hides copy.
- `docs/designs/partners/add-contact.png` — Add contact drawer: First name\* / Last name / Role /
  Email / Phone / Notes + **"Set as primary contact"** checkbox ("Makes this the partner's main
  point of contact. Any existing primary is unset. A partner can have only one primary — or none.").
- `docs/designs/partners/edit-contact.html` — Edit contact (pre-filled).

## Dependencies

- 09 (contact mutation hooks), 12 (detail drawer + tabs).

## Scope

- **Contacts tab** — render from the partner detail's `Partner.contacts` (single field; **no extra
  query**). Two sections: **Active** (ordered primary-first) and **Archived**. Each contact card:
  avatar, name, **Primary** badge (when primary), role, email, phone, and an overflow menu (Edit /
  Archive or Restore / **Set primary**), gated by the matching `partner.contacts.*` key. "Add
  contact" gated `partner.contacts.create`.
- **Nested contact drawer** (create + edit) — opened over the partner detail; fields per
  `add-contact.png`: First name\* (1–80), Last name, Role, Email, Phone, Notes, and **Set as primary
  contact** checkbox with the design copy. Plain `useState`; map errors via the error→i18n map +
  `toast.error`.
- **Set primary** — from the contact overflow menu (or the create/edit checkbox); calls
  `setPrimaryPartnerContact` (or create/update with `isPrimary`). **It is a state change, not
  destructive** — neutral styling, no destructive confirm. The previous primary is cleared by the
  backend (Task 08); reflect the new primary optimistically/after refetch.
- **Archive / restore contact** — archive = destructive-style action gated `partner.contacts.archive`
  (moves the card to the Archived section; if it was primary, it is no longer primary); restore =
  neutral, gated `partner.contacts.restore`. Both idempotent server-side.
- **Archived parent** — when the partner is archived, all contact actions are disabled/read-only
  (full polish in Task 14; backend also rejects — Task 08).

## Non-scope

- Partner-level archive/restore (Task 12); mobile/a11y focus polish (Task 14); order recipient
  selection / portal.

## Implementation Notes

- Use a **local primary-contact reducer/helper** so the UI reflects "at most one primary — or none"
  immediately; the backend partial-unique index is the source of truth.
- Reuse the avatar + badge primitives from the list/detail. The nested drawer must trap focus and
  return focus to its opener (Task 14 verifies).

## Likely Files / Modules

- `apps/dashboard/src/modules/partners/components/{partner-contacts-tab,partner-contact-card,partner-contact-drawer,partner-contact-form,partner-contact-actions-menu}.tsx`.
- `apps/dashboard/src/modules/partners/lib/primary-contact-reducer.ts`.

## Acceptance Criteria

- [ ] Contacts tab renders Active + Archived sections from `Partner.contacts`; primary-first
      ordering; Primary badge.
- [ ] Add/Edit nested contact drawer with First name\* + optional fields + Set-as-primary checkbox
      (design copy); gated `partner.contacts.create`/`update`.
- [ ] Set primary is neutral (not destructive); clears the previous primary; reflects zero-primary
      after archiving the primary.
- [ ] Archive (gated `partner.contacts.archive`) / restore (gated `partner.contacts.restore`) move
      contacts between sections; disabled when the partner is archived.

## Test Expectations

- [ ] Task 15 dashboard logic: primary-contact reducer (one primary or none). Manual/design QA:
      contacts add/edit/archive/restore, set primary, archived parent. Storybook stories for contacts
      tab + add/edit contact states.

## Validation

- [ ] `pnpm --filter @runsheet/dashboard typecheck`
- [ ] `pnpm --filter @runsheet/dashboard test -- src/modules/partners`

## Permission / Security Notes

- Each contact action gated by the matching `partner.contacts.*` key; backend re-checks and enforces
  the ownership chain + archived-parent rejection. Set-primary single-primary invariant is enforced
  server-side.

## Activity Logging Notes

- Mutations record `partner_contact.created/updated/archived` (Task 08); set-primary = an
  `is_primary` delta; restore = a `status` delta. No raw PII surfaced into metadata.

## Handoff Notes

- Task 14 finalizes focus management for the nested contact drawer + archived read-only labels; Task
  15 covers the reducer + manual QA.
