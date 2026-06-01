export const formatRelatedAttendeeMetadata = ({
  relation,
  guestlistName,
  displayId,
}: {
  relation: string | null;
  guestlistName: string;
  displayId: string;
}): string => {
  const parts = relation
    ? [relation, guestlistName, displayId]
    : [guestlistName, displayId];
  return parts.join(" · ");
};
