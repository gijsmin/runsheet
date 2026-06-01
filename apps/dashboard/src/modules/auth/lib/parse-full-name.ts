/**
 * Splits a single "Full name" string into `{ firstName, lastName }` for the
 * register payload. First whitespace splits; trailing tokens collapse into
 * lastName; if no whitespace exists, firstName is duplicated into lastName so
 * the API schema (which requires both) accepts the value.
 */
export const parseFullName = (
  input: string,
): { firstName: string; lastName: string } => {
  const trimmed = input.trim();
  if (trimmed === "") return { firstName: "", lastName: "" };

  const firstSpaceIndex = trimmed.search(/\s/);
  if (firstSpaceIndex === -1) {
    return { firstName: trimmed, lastName: trimmed };
  }

  const firstName = trimmed.slice(0, firstSpaceIndex);
  const lastName = trimmed.slice(firstSpaceIndex + 1).trim();
  return {
    firstName,
    lastName: lastName === "" ? firstName : lastName,
  };
};
