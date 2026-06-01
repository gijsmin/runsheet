type PickerAttendee = {
  id: string;
  name: string;
  displayId: string;
};

/**
 * Eligible same-event attendees for the related-attendee picker: excludes the
 * current attendee (no self-link) and any already-related attendee, then narrows
 * by a case-insensitive name/displayId search. The server re-enforces the
 * same-event + self-link + duplicate rules (spec 0029 §Validation Rules).
 */
export const filterRelatedCandidates = ({
  candidates,
  selfId,
  relatedIds,
  search,
}: {
  candidates: readonly PickerAttendee[];
  selfId: string;
  relatedIds: ReadonlySet<string>;
  search: string;
}): PickerAttendee[] => {
  const query = search.trim().toLowerCase();
  return candidates.filter((candidate) => {
    if (candidate.id === selfId) return false;
    if (relatedIds.has(candidate.id)) return false;
    if (query.length === 0) return true;
    return (
      candidate.name.toLowerCase().includes(query) ||
      candidate.displayId.toLowerCase().includes(query)
    );
  });
};
