# Seeding

Run:

```bash
pnpm --filter @runsheet/api db:seed
```

This seeds system roles/permissions and one local dataset.

The seed is idempotent and never clears existing data. For a destructive fresh
start, use `pnpm db:reset`, which drops and recreates schema `public` (after a
confirmation prompt), runs `db:push`, then runs this seed.

Login:

```
admin@runsheet.events
Password123!
```

Workspace slug: `runsheet`.

Additional seeded users (all `Password123!`):
- `manager@runsheet.events` — workspace admin
- `viewer@runsheet.events` — workspace viewer
- `creator@runsheet.events` — workspace event creator

## Seeded invitations

The dataset creates one pending, one revoked, and one expired workspace
invitation:

- `invitee-pending@runsheet.events`
- `invitee-revoked@runsheet.events`
- `invitee-expired@runsheet.events`

The seed CLI prints the pending invitation token and accept URL in non-production
mode. That output is intentional human-facing CLI output, not structured logs.
Production seed output hides the raw token.

## Seeded events

The dataset includes realistic event-date examples covering the main lifecycle states:

- `Harbor Lights Festival 2026` — draft, no dates.
- `Northside Summer Festival` — active main festival with 17 operational dates: 10 build-up + 2 show + 5 build-off. Spans 10 days in the past through 6 days in the future, so its schedule state is current after seeding.
- `Founders Night Showcase` — short active one-day event with a single `Show Day` date, ~1 week out.
- `Winter Warehouse Show 2025` — archived past event with 4 dates: 1 load-in, 2 show days, 1 load-out (all ~30 days in the past).

Event memberships on `Northside Summer Festival`: manager → `event_manager`, viewer → `viewer`. Creator has no event membership, so manual checks can verify that event creation does not auto-grant event access.

## Seeded event items

The active main festival includes the Settings → Items design fixture. It seeds
8 active items and 1 archived item so local QA can open the Items settings page
and land on `VIP Wristband` without UI mocks:

- `VIP Wristband` — Access, attendees, unlimited, active.
- `Meal Voucher` — Voucher, attendees + orders, per-date metadata, active.
- `Forklift` — Equipment, orders, per-date metadata, active.
- `Parking Pass` — Logistics, attendees + orders, 120 total, active.
- `Artist Merch Pack` — Merch, attendees, 80 total, active.
- `Press Accreditation` — Access, attendees, 40 total, active.
- `Drink Tokens` — Voucher, attendees + orders, per-date metadata, active.
- `Two-way Radio` — Equipment, operational, 24 total, active.
- `Early-bird Drink Voucher` — Voucher, attendees, 50 total, archived.

`EQUIPMENT` is a first-class item category in the fixture and API model. The
per-date rows store/display `quantityLimitMode = PER_DATE`; numeric per-date
limit values, allocation, assignment, and issuing enforcement remain future
workflows.

The seed is idempotent. Rerunning it does not reset passwords, reset invitation
state, or overwrite existing local edits.

Implementation lives under `apps/api/src/modules/seed-data/`; the CLI entrypoint
is `apps/api/seed.ts`.
