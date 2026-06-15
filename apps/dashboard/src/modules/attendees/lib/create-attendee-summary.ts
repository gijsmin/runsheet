/**
 * Pure helpers for the Create Attendee draft summary panel: selected-date count
 * and the ordered list of blocking issues that gates the "Ready to create" pill
 * and the Issues card. No React/GraphQL so they unit-test directly.
 */

export type SelectedDatesSummary = {
  /** Selected dates that are real event dates (stale ids ignored). */
  selected: number;
  total: number;
};

/** "{selected} of {total}" — clamps to valid event dates so it never exceeds total. */
export const summarizeSelectedDates = (
  selectedDateIds: readonly string[],
  eventDateOptions: readonly { id: string }[],
): SelectedDatesSummary => {
  const valid = new Set(eventDateOptions.map((date) => date.id));
  const selected = new Set(selectedDateIds.filter((id) => valid.has(id)));
  return { selected: selected.size, total: eventDateOptions.length };
};

/** A blocking reason the attendee cannot be created yet. */
export type CreateAttendeeIssue =
  | "name-required"
  | "dates-required"
  | "fields-incomplete";

/**
 * Ordered blocking issues. Empty array → "Ready to create". `datesRequired` is
 * the multi-date "must pick ≥1 date" rule (single/zero-date events pass it).
 */
export const getCreateAttendeeIssues = ({
  nameValid,
  datesRequiredButEmpty,
  requiredFieldsComplete,
}: {
  nameValid: boolean;
  datesRequiredButEmpty: boolean;
  requiredFieldsComplete: boolean;
}): CreateAttendeeIssue[] => {
  const issues: CreateAttendeeIssue[] = [];
  if (!nameValid) issues.push("name-required");
  if (datesRequiredButEmpty) issues.push("dates-required");
  if (!requiredFieldsComplete) issues.push("fields-incomplete");
  return issues;
};
