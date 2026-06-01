# 05. Dashboard event dates hook and save state

## Spec Section

[0025 §API or Handler Changes](../../specs/0025-event-settings-and-memberships.md),
§Failure States, §UI Notes.

## Objective

Update event-date mutation plumbing for inline row editing: coalesced refreshes,
clear pending state, mutation errors, and page-level save status inputs.

## Context

The current `useEventDates` hook refreshes `EventBySlug` after every mutation.
The v2 inline editor can produce bursts of row commits, so refreshes should be
debounced/trailing-edge and cleaned up on unmount.

## Dependencies

- Task 03.

## Files Likely Affected

- `apps/dashboard/src/modules/events/api/use-event-dates.ts`
- Optional pure helper/test from Task 03 for debounce/save-state behavior.
- `apps/dashboard/src/modules/events/components/event-date-ranges-section.tsx`
  and `event-basics-settings-form.tsx` later consume this hook.

## Concrete Implementation Steps

- Replace immediate post-mutation refresh with a trailing debounce near 200 ms.
- Ensure multiple successful create/update/remove mutations in a burst schedule
  one network refresh.
- Clear timers on unmount or when workspace/event slug changes.
- Use a pending-count or equivalent state model so concurrent row mutations
  cannot make the page-level save tag show Saved while another save is in flight.
- Expose enough state for the page-level save tag to know when date mutations or
  pending refreshes are active.
- Preserve return values from create/update/remove so callers can transition
  draft rows to saved rows.
- Return mutation results once the mutation succeeds; surface debounced refresh
  failures separately as stale-state/network refresh errors instead of treating
  the mutation as failed.
- Keep failed mutations from scheduling a success refresh unless needed to
  recover state after partial backend writes.
- Map network/server failures back to callers so inline row errors and card
  banners can render without toast-only feedback.

## Acceptance Criteria

- Successful date mutation bursts do not trigger one `EventBySlug` network query
  per mutation.
- Callers can distinguish in-flight, success, and failure state.
- Concurrent mutations keep the page-level save state in Saving until every
  mutation and required refresh has settled.
- A successful mutation with a failed follow-up refresh does not leave a draft
  row falsely unsaved or trigger duplicate retries; the stale refresh error is
  surfaced separately.
- Draft-row create failures leave the row client-side.
- Saved-row update failures leave dirty values visible for retry.
- Remove failures leave the row visible.
- Timer cleanup prevents stale refreshes after navigation.

## Testing Requirements

- Cover debounce/save scheduling with the mandatory pure helper from Task 03 and
  Vitest fake timers.
- Run dashboard helper tests and `pnpm typecheck`.

## Risks / Edge Cases

- urql cache updates plus manual `EventBySlug` refresh may interact; verify the
  route context has fresh dates after debounced refresh.
- A slug change during pending refresh should not refresh the old slug after
  navigation.

## Permission Keys Touched

- Date mutations consume the General edit affordance and approved backend
  dual-key policy from Task 00/01.

## Activity Log Entries

- Existing backend `event.date_created`
- Existing backend `event.date_updated`
- Existing backend `event.date_removed`

## Handoff Notes

Do not build row UI in this task. Provide hook/state behavior for Task 07.
