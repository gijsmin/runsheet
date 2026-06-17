export type AttendeeRowAssignedItem = {
  readonly id: string;
  readonly status?: string | null | undefined;
  readonly item: {
    readonly id: string;
    readonly name: string;
    readonly color?: string | null | undefined;
  } | null;
};

export type AttendeeRowItemBadge = {
  key: string;
  label: string;
  count: number;
  color: string | null;
};

export type AttendeeRowItemBadgeResult = {
  badges: AttendeeRowItemBadge[];
  overflowCount: number;
};

export const getAttendeeRowItemBadges = (
  assignedItems: readonly AttendeeRowAssignedItem[],
  limit = 3,
): AttendeeRowItemBadgeResult => {
  const grouped = new Map<string, AttendeeRowItemBadge>();

  for (const assignedItem of assignedItems) {
    const item = assignedItem.item;
    if (!item) continue;
    // Glance chips show only confirmed items; pending/declined/revoked are
    // managed in the assigned-items matrix and must not read as "carried" here.
    if (assignedItem.status && assignedItem.status !== "APPROVED") continue;

    const existing = grouped.get(item.id);
    if (existing) {
      existing.count += 1;
      continue;
    }

    grouped.set(item.id, {
      key: item.id,
      label: item.name,
      count: 1,
      color: item.color ?? null,
    });
  }

  const allBadges = Array.from(grouped.values());
  const visibleCount = Math.max(0, limit);

  return {
    badges: allBadges.slice(0, visibleCount),
    overflowCount: Math.max(0, allBadges.length - visibleCount),
  };
};

export const formatAttendeeRowTimestamp = (
  value: string | null | undefined,
): string => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(date);
};
