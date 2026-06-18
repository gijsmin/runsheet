# Event-date behavior

How event dates drive the attendee surfaces (create, detail, assigned-items matrix) and the
check-in date context. Everything keys off the event's date count, modelled as a three-state
mode in [`event-date-behavior.ts`](../../apps/dashboard/src/modules/attendees/lib/event-date-behavior.ts):
`none` (no dates), `single` (exactly one), `multi` (two or more).

## At a glance

| Surface         | Single-date event          | Multi-date event                    |
| --------------- | -------------------------- | ----------------------------------- |
| Create attendee | no selector, implicit date | multi-select, at least one          |
| Detail attendee | no selector, implicit date | editable multi-select, at least one |
| Items matrix    | `Quantity`                 | `EVENT / No date` + selected dates  |
| Check-in        | no selector                | one active operational date         |

## Attendee dates vs check-in date

Two distinct concepts — do not conflate their controls:

- **Attendee dates** (create/detail) — which dates the attendee attends. **Multi-select.**
- **Check-in date** — the operational date currently being checked. **Single-select** (exactly
  one active date at all times). Never a multi-select control.

## Rules

### Single-date events

- Date selection is hidden everywhere; every attendee implicitly attends the one date (the id
  is still sent in the create payload).
- The assigned-items matrix shows a single **`Quantity`** column — no `EVENT / No date`, no date
  column, and no visible event-level/date-specific distinction (operationally everything belongs
  to the one implicit date).
- Detail shows no date-edit controls (there is nothing to edit).

### Multi-date events

- Attendees pick **at least one** attending date. Create starts empty so the operator chooses
  explicitly (an attendee is never silently bound to every date); submit is blocked until ≥1 date
  is selected.
- Detail dates are editable; removing the **last** selected date is prevented in the UI (the date
  selector's `minSelected={1}`) and rejected by the backend. Removing a date that still has
  assigned items pinned to it is rejected (`ATTENDEE_DATE_HAS_ASSIGNED_ITEMS`) and the UI reverts
  to server state.
- The matrix shows the **`EVENT / No date`** column (for event-level items) plus one column per
  selected attendee date. Event-level items apply across all selected dates; date-specific items
  are assignable only in their own selected date columns.

### Items

- **Event-level** (non-date-specific) items map to no `eventDateId`.
- **Date-specific** items map to a specific event date id; in single-date mode they map to the one
  implicit date and are unavailable if they do not support it.

## Check-in date context (operational implementation deferred)

The operational check-in page is not built yet (the route is a placeholder). The date contract it
must follow when it ships:

- **Single-date event** — no date selector; all attendees/items for the event are in scope.
- **Multi-date event** — a required **single-select** active date (exactly one, never empty).
  Default via `getDefaultCheckInDateId`: (1) today's event date in the event timezone, else (2) the
  first upcoming show day, else (3) the first upcoming event date, else (4) the first event date.
  Filter attendees to those whose attending dates include the active date; show event-level items
  for them and date-specific items only for the active date.

The pure default helper (`getDefaultCheckInDateId`) ships now and is unit-tested; wiring it into a
check-in UI is future work (its own spec). See [check-in domain](../domains/check-in.md).

## Backend invariants (already enforced)

[`attendee-dates.ts`](../../apps/api/src/modules/attendees/helpers/attendee-dates.ts)
(`resolveAttendeeEventDateIds`): single-date auto-assigns the only date; multi-date requires ≥1
(`INVALID_INPUT`); an empty set on a multi-date attendee is rejected on both create and update.
`update-attendee` blocks removing a date with active assigned items
(`ATTENDEE_DATE_HAS_ASSIGNED_ITEMS`, with the conflicting items in the error details). The frontend
mirrors these rules; the backend stays authoritative.
