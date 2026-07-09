/**
 * Current-note lifecycle rule (spec 0032 D6): the reviewer note belongs to the
 * declined state. Any transition that takes a row out of `declined` — a
 * partner correction back to `pending` (0033) or an internal reactivation to
 * `approved` — clears the current note; history stays in activity. Shared by
 * the internal review paths and the 0033 portal edit path.
 */
export const reviewNoteClearsOnTransition = (
  from: string,
  to: string,
): boolean => from === "declined" && to !== "declined";
