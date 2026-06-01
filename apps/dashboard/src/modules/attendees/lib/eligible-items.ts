type EligibilityCandidate = {
  status: string;
  assignmentScope: string;
};

/**
 * UX pre-filter for the attendee assign-item picker: keep only ACTIVE
 * (non-archived/deleted) items whose assignment scope includes attendees. The
 * server stays authoritative on scope/targeting (spec 0029 §Implementation
 * Notes); this only trims the picker so operators see plausible options.
 */
export const isAttendeeAssignableItem = (item: EligibilityCandidate): boolean =>
  item.status === "ACTIVE" &&
  (item.assignmentScope === "ATTENDEES" ||
    item.assignmentScope === "ATTENDEES_AND_ORDERS");
