/** Returns a stable display label for a user-like row. */
export const userDisplayLabel = (user: {
  firstName?: string | null;
  lastName?: string | null;
}): string => {
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");
  return fullName || "a member";
};
