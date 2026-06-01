import {
  type ActivityPeriodLabel,
  groupActivityByPeriod,
} from "@/modules/workspaces/activity/lib/activity-feed";

export type MemberActivityRowForDisplay = {
  type: string;
  summary?: string | null;
  actorLabel?: string | null;
  actorUser?: {
    email?: string | null;
    firstName?: string | null;
    lastName?: string | null;
  } | null;
  eventId?: string | null;
  event?: { id: string; slug: string; name: string } | null;
  actorType?: string | null;
  actorUserId?: string | null;
  createdAt: string;
};

export type MemberActivityFilters = {
  search: string;
  eventId: string;
  type: string;
};

export const filterMemberActivityRows = <
  TRow extends MemberActivityRowForDisplay,
>(
  rows: readonly TRow[],
  filters: MemberActivityFilters,
): TRow[] => {
  const query = filters.search.trim().toLocaleLowerCase();
  return rows.filter((row) => {
    if (filters.eventId !== "all" && row.eventId !== filters.eventId) {
      return false;
    }
    if (filters.type !== "all" && row.type !== filters.type) return false;
    if (!query) return true;
    const haystack = [
      row.type,
      row.summary,
      row.actorLabel,
      row.actorUser?.email,
      row.actorUser?.firstName,
      row.actorUser?.lastName,
      row.event?.name,
    ]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase();
    return haystack.includes(query);
  });
};

export const groupMemberActivityRows = <
  TRow extends MemberActivityRowForDisplay,
>(
  rows: readonly TRow[],
  now: Date,
): Array<{ label: ActivityPeriodLabel; rows: TRow[] }> =>
  groupActivityByPeriod(rows, now);

export const getUniqueActivityEvents = (
  rows: readonly MemberActivityRowForDisplay[],
): Array<{ id: string; name: string }> => {
  const events = new Map<string, string>();
  for (const row of rows) {
    if (row.event) events.set(row.event.id, row.event.name);
  }
  return Array.from(events, ([id, name]) => ({ id, name }));
};
