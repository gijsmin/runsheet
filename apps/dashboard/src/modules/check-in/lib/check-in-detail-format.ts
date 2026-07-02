type PersonNameSource = {
  firstName?: string | null;
  lastName?: string | null;
} | null;

/** Formats a nullable actor name for check-in detail cards. */
export const authorName = (createdBy: PersonNameSource): string => {
  const name = [createdBy?.firstName, createdBy?.lastName]
    .filter((part): part is string => Boolean(part?.trim()))
    .join(" ")
    .trim();
  return name || "Team";
};

/** Formats custom-field values for the check-in detail info list. */
export const formatFieldValue = (
  value: unknown,
  checkboxYes: string,
): string => {
  if (value == null) return "";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? checkboxYes : "";
  return String(value);
};
