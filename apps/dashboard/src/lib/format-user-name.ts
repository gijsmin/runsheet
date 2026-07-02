/** "First Last" (whitespace-trimmed), falling back to email, then "". */
export const formatUserName = (user: {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
}): string => {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return name || user.email || "";
};
