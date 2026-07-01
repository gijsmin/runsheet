import type {
  Attendee,
  AttendeeCustomFieldValueData,
  Event,
  Guestlist,
  Repositories,
} from "@runsheet/database";

/** A custom-field definition paired with this attendee's value (null if unset). */
export type BriefingCustomField = {
  id: string;
  /** Stable per-guestlist key — the portable reference used by configured rows. */
  key: string;
  label: string;
  value: AttendeeCustomFieldValueData;
};

export type BriefingAssignedItem = {
  itemId: string;
  itemName: string;
  note: string | null;
  category: string | null;
  status: string;
  eventDateId: string | null;
};

/** An event date with a renderer-ready label (event `name`, else a formatted date). */
export type BriefingEventDate = { id: string; label: string };

/**
 * The bounded data bag for briefing rendering (spec 0037). Loaded from
 * catalog-allowed sources ONLY — attendee, guestlist, event, custom-field
 * definitions + values, non-deleted assigned items (+ item name/notes/category/
 * date), and event dates. **No order/partner data is ever loaded.**
 */
export type BriefingData = {
  attendee: Attendee;
  guestlist: Guestlist;
  event: Event;
  /** customFieldId -> stored value (drives variable + condition resolution). */
  customFieldValues: Map<string, AttendeeCustomFieldValueData>;
  /** Ordered field definitions + values (drives the attendee_details block). */
  customFields: BriefingCustomField[];
  assignedItems: BriefingAssignedItem[];
  eventDates: BriefingEventDate[];
};

type BriefingDataRepos = Pick<
  Repositories,
  | "customFields"
  | "attendeeCustomFieldValues"
  | "assignedItems"
  | "items"
  | "eventDates"
>;

const formatEventDateLabel = (
  date: { name: string | null; startsAt: Date },
  timeZone: string,
): string => {
  if (date.name) return date.name;
  const options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    day: "numeric",
    month: "long",
  };
  try {
    return new Intl.DateTimeFormat("en-GB", { ...options, timeZone }).format(
      date.startsAt,
    );
  } catch {
    // An invalid/unknown timezone must not break the render.
    return new Intl.DateTimeFormat("en-GB", options).format(date.startsAt);
  }
};

export const loadBriefingData = async (
  repos: BriefingDataRepos,
  args: { attendee: Attendee; guestlist: Guestlist; event: Event },
): Promise<BriefingData> => {
  const { attendee, guestlist, event } = args;

  const [valueRows, fieldDefs, itemRows, eventDateRows] = await Promise.all([
    repos.attendeeCustomFieldValues.listByAttendeeIds({
      attendeeIds: [attendee.id],
    }),
    repos.customFields.listForGuestlist({ guestlistId: guestlist.id }),
    // `listByAttendeeIds` already excludes soft-deleted rows.
    repos.assignedItems.listByAttendeeIds({ attendeeIds: [attendee.id] }),
    repos.eventDates.listForEvent(event.id),
  ]);

  const customFieldValues = new Map<string, AttendeeCustomFieldValueData>();
  for (const row of valueRows) {
    customFieldValues.set(row.customFieldId, row.value ?? null);
  }
  const customFields: BriefingCustomField[] = fieldDefs.map((field) => ({
    id: field.id,
    key: field.key,
    label: field.label,
    value: customFieldValues.get(field.id) ?? null,
  }));

  const itemIds = [...new Set(itemRows.map((row) => row.itemId))];
  const items = itemIds.length
    ? await repos.items.findByIds({ ids: itemIds })
    : [];
  const itemById = new Map(items.map((item) => [item.id, item]));
  const assignedItems: BriefingAssignedItem[] = itemRows.map((row) => {
    const item = itemById.get(row.itemId);
    return {
      itemId: row.itemId,
      itemName: item?.name ?? "",
      note: item?.description ?? null,
      category: item?.category ?? null,
      status: row.status,
      eventDateId: row.eventDateId ?? null,
    };
  });

  const eventDates: BriefingEventDate[] = eventDateRows.map((date) => ({
    id: date.id,
    label: formatEventDateLabel(date, event.timezone),
  }));

  return {
    attendee,
    guestlist,
    event,
    customFieldValues,
    customFields,
    assignedItems,
    eventDates,
  };
};
