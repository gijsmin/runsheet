/** Display helpers shared by the role-detail tab components. */

/** Returns `"first last"` if either side is present, otherwise the email. */
export const getUserName = (user: {
  firstName?: string | null;
  lastName?: string | null;
  email: string;
}): string => {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return name || user.email;
};

/** Formats an ISO date string or `Date` as e.g. `"May 14, 2026"`. */
export const formatDate = (value: string | Date): string =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));

/** Renders the first and last `startsAt` of an event, deduped on a single date. */
export const formatEventDateRange = (
  dates: readonly { startsAt: string | Date }[] | undefined,
): string => {
  const sorted = [...(dates ?? [])].sort(
    (left, right) =>
      new Date(left.startsAt).getTime() - new Date(right.startsAt).getTime(),
  );
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (!first) return "";
  if (!last || first.startsAt === last.startsAt)
    return formatDate(first.startsAt);
  return `${formatDate(first.startsAt)} - ${formatDate(last.startsAt)}`;
};
