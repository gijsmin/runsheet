# 11. Create and edit partner forms

Status: **not started**

## Spec Section

[0030 §UI Notes](../../specs/0030-workspace-partners-and-partner-contacts.md) (create/edit partner),
§Validation Rules.

## Goal

Add the create and edit partner drawer forms, with the full 10-value type picker, normalized
optional fields, dirty-state handling, and archived read-only behavior.

## Design Reference

- `docs/designs/partners/create-partner.png` — Create partner drawer: **Partner name\*** (helper),
  **Type\*** badge picker, **Website** (https://), **Email domain** ("No @"), **Phone**; dirty-state
  footer ("No unsaved changes" / "Cancel" / "Create partner").
- `docs/designs/partners/partners-create` / `partners-create.png` — full create-partner surface
  reference; keep it aligned with the drawer form requirements.
- `docs/designs/partners/partners-edit` / `partners-edit.html` — Edit partner (pre-filled).
- **Design note:** the mockup shows ~8 type badges (omits Artist, Volunteer Organization) — it is
  **illustrative**. The picker must render **all 10** enum values.

## Dependencies

- 09 (mutation hooks + permission helpers), 10 (route shell + drawer plumbing).

## Scope

- **Create partner drawer** — opened from the list "Create partner" action (gated `partner.create`).
  Fields: Name\* (1–120), **Type\* picker rendering all 10 values** (artist, agency, crew_company,
  supplier, sponsor, press, security, hospitality, volunteer_organization, other), Website, Email
  domain, Phone, Notes. Plain `useState` form (mirror `role-create-drawer.tsx` — no react-hook-form).
  Validate before submit; map server errors via the error→i18n map + `toast.error`; success toast +
  close + refresh.
- **Edit partner drawer** — opened from the Details tab "Edit" (gated `partner.update`); pre-filled;
  patch-style submit (only changed fields). **Disabled/blocked when the partner is archived**
  (read-only until restored).
- **Dirty-state footer** — "No unsaved changes" vs "Unsaved changes"; submit disabled until valid +
  dirty; cancel discards.

## Non-scope

- Contact forms (Task 13); detail tabs (Task 12); the type filter on the list (Task 10).

## Implementation Notes

- Normalize on the client only for display; the server (Tasks 02/07) is the source of truth for
  website/email-domain/phone normalization.
- Reuse the type-badge component used by the list/detail so colors/labels match `partners-list.png`.
- i18n keys only; design-system tokens only; no order/portal/file/login fields.

## Likely Files / Modules

- `apps/dashboard/src/modules/partners/components/{partner-create-drawer,partner-edit-drawer,partner-form-fields,partner-type-picker}.tsx`.
- `apps/dashboard/src/modules/partners/lib/partner-error-map.ts`.

## Acceptance Criteria

- [ ] Create form: Name\* + **Type\* (all 10 values)** + Website + Email domain + Phone + Notes; gated
      `partner.create`; success/error handling.
- [ ] Edit form: pre-filled, patch-style, gated `partner.update`; **read-only when archived**.
- [ ] Dirty-state footer; submit disabled until valid + dirty.
- [ ] Type picker renders all 10 values despite the partial mockup.

## Test Expectations

- [ ] Task 15 manual/design QA (create/edit forms, all-10 picker, archived read-only) + Storybook
      stories for create/edit states.

## Validation

- [ ] `pnpm --filter @runsheet/dashboard typecheck`
- [ ] `pnpm --filter @runsheet/dashboard test -- src/modules/partners`

## Permission / Security Notes

- Create gated `partner.create`, edit `partner.update`; affordances hidden/disabled without the key.
  Archived partners are read-only client-side **and** server-side (Task 07 `assertPartnerEditable`).

## Activity Logging Notes

- None client-side; the mutations record `partner.created`/`partner.updated` (Task 07).

## Handoff Notes

- Task 12 opens the edit form from the Details tab; Task 14 finalizes archived read-only labeling +
  focus management.
