import type {
  Attendee,
  AttendeeCustomFieldValueData,
  Event,
  Guestlist,
  Repositories,
} from "@runsheet/database";

export type BriefingAssignedItem = {
  itemId: string;
  category: string | null;
  status: string;
};

/**
 * The bounded data bag for briefing rendering (spec 0037 §Rendering Behavior).
 * Loaded from catalog-allowed sources ONLY — attendee, guestlist, event,
 * attendee custom-field values, and non-deleted assigned items (+ item
 * category). **No order/partner data is ever loaded**, even for order-sourced
 * attendees.
 */
export type BriefingData = {
  attendee: Attendee;
  guestlist: Guestlist;
  event: Event;
  /** customFieldId -> stored value (preserves the jsonb value shape). */
  customFieldValues: Map<string, AttendeeCustomFieldValueData>;
  assignedItems: BriefingAssignedItem[];
};

type BriefingDataRepos = Pick<
  Repositories,
  "attendeeCustomFieldValues" | "assignedItems" | "items"
>;

export const loadBriefingData = async (
  repos: BriefingDataRepos,
  args: { attendee: Attendee; guestlist: Guestlist; event: Event },
): Promise<BriefingData> => {
  const { attendee, guestlist, event } = args;

  const valueRows = await repos.attendeeCustomFieldValues.listByAttendeeIds({
    attendeeIds: [attendee.id],
  });
  const customFieldValues = new Map<string, AttendeeCustomFieldValueData>();
  for (const row of valueRows) {
    customFieldValues.set(row.customFieldId, row.value ?? null);
  }

  // `listByAttendeeIds` already excludes soft-deleted rows.
  const itemRows = await repos.assignedItems.listByAttendeeIds({
    attendeeIds: [attendee.id],
  });
  const itemIds = [...new Set(itemRows.map((row) => row.itemId))];
  const items = itemIds.length
    ? await repos.items.findByIds({ ids: itemIds })
    : [];
  const categoryByItemId = new Map(
    items.map((item) => [item.id, item.category]),
  );
  const assignedItems: BriefingAssignedItem[] = itemRows.map((row) => ({
    itemId: row.itemId,
    category: categoryByItemId.get(row.itemId) ?? null,
    status: row.status,
  }));

  return { attendee, guestlist, event, customFieldValues, assignedItems };
};
