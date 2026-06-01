/** Compares two email addresses using the dashboard's auth-match semantics. */
export const emailsMatch = (left: string, right: string): boolean =>
  left.trim().toLowerCase() === right.trim().toLowerCase();
