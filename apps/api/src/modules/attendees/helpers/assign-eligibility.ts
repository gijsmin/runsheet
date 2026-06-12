import type { Attendee, Item, Repositories } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

/**
 * Item assignment eligibility, derived entirely from the 0027 item record
 * (spec 0029 §Validation Rules; `docs/domains/items.md` §"Item Assignment",
 * §"Assignment Scope", §"Guestlist Targeting", §Invariants). The item and the
 * `event_date_id` are resolved inside the caller's transaction so the checks
 * read the committed item-targeting/date rows.
 *
 * Enforced (stable assignment-availability error codes, since these are client
 * choices, not auth):
 * - item exists, is NOT soft-deleted, and belongs to the SAME event as the
 *   attendee (`docs/domains/items.md` Invariant: "The assigned item attendee
 *   must belong to the same event as the item");
 * - the item's assignment scope INCLUDES attendees (`attendees` or
 *   `attendees_and_orders`); an `orders`/`operational`-scoped item is not an
 *   attendee assignment in this slice;
 * - the item's guestlist targeting ALLOWS the attendee's CURRENT guestlist —
 *   no targeting rows means all (non-deleted) guestlists in the event, one or
 *   more rows means only those guestlists;
 * - date scoping matches the assigned row: a `not_date_specific` item accepts
 *   no date, and a `specific_dates` item requires one of its targeted dates.
 *
 * Per-date and item-wide quantity limits are NOT enforced here — 0029 ships the
 * assigned-items foundation only and defers allocation/limits to later specs
 * (spec 0029 Open Questions; `docs/domains/items.md` quantity-limit notes).
 *
 * Returns the resolved item so the caller can record `item_id` in activity.
 */
export const resolveAssignableItem = async (args: {
  repos: Repositories;
  attendee: Attendee;
  itemId: string;
  eventDateId: string | null;
}): Promise<{ item: Item }> => {
  const { repos, attendee } = args;

  const item = await repos.items.findById(args.itemId);
  if (
    !item ||
    item.deletedAt !== null ||
    item.eventId !== attendee.eventId ||
    item.workspaceId !== attendee.workspaceId
  ) {
    throw new ApiError("INVALID_INPUT", "Item is not valid for this event", {
      path: ["itemId"],
    });
  }

  assertItemAssignmentScopeAllowsAttendees(item.assignmentScope, ["itemId"]);

  await assertItemTargetsGuestlist(repos, item, attendee.guestlistId);
  await assertEventDateAllowed(repos, item, attendee, args.eventDateId);

  return { item };
};

/**
 * Guestlist-targeting gate. No targeting rows = the item applies to all
 * guestlists in its event, so any current guestlist is allowed. With rows, the
 * attendee's current guestlist must be one of them.
 */
export const itemAssignmentScopeAllowsAttendees = (
  scope: Item["assignmentScope"],
): boolean => {
  const normalized = scope ?? "attendees";
  return normalized === "attendees" || normalized === "attendees_and_orders";
};

export const assertItemAssignmentScopeAllowsAttendees = (
  scope: Item["assignmentScope"],
  path: string[],
): void => {
  if (itemAssignmentScopeAllowsAttendees(scope)) return;
  throw new ApiError(
    "ASSIGNED_ITEM_SCOPE_UNAVAILABLE",
    "Item cannot be assigned to attendees",
    { path },
  );
};

export const assertGuestlistTargetsAllow = (
  targetGuestlistIds: readonly string[],
  guestlistId: string,
  path: string[],
): void => {
  if (targetGuestlistIds.length === 0) return;
  if (targetGuestlistIds.includes(guestlistId)) return;
  throw new ApiError(
    "ASSIGNED_ITEM_GUESTLIST_UNAVAILABLE",
    "Item is not available for the selected guestlist",
    { path },
  );
};

export const assertAssignedEventDateAllowedByScope = (args: {
  appliesToMode: Item["appliesToMode"];
  eventDateId: string | null;
  allowedEventDateIds: readonly string[];
  path: string[];
}): void => {
  if (args.appliesToMode === "not_date_specific") {
    if (args.eventDateId === null) return;
    throw new ApiError(
      "ASSIGNED_ITEM_DATE_UNAVAILABLE",
      "Item is not date-specific; an event date cannot be assigned",
      { path: args.path },
    );
  }

  if (args.eventDateId === null) {
    throw new ApiError(
      "ASSIGNED_ITEM_DATE_REQUIRED",
      "Select a date for this item",
      { path: args.path },
    );
  }

  if (args.allowedEventDateIds.includes(args.eventDateId)) return;
  throw new ApiError(
    "ASSIGNED_ITEM_DATE_UNAVAILABLE",
    "Event date is not in the item's date scope",
    { path: args.path },
  );
};

export const assertItemTargetsGuestlist = async (
  repos: Repositories,
  item: Item,
  guestlistId: string,
  path: string[] = ["itemId"],
): Promise<void> => {
  const targets = await repos.itemGuestlists.listByItemIds({
    itemIds: [item.id],
  });
  assertGuestlistTargetsAllow(
    targets.map((target) => target.guestlistId),
    guestlistId,
    path,
  );
};

/** Asserts a pinned event date is one of the attendee's selected dates. */
const assertEventDateBelongsToAttendee = async (
  repos: Repositories,
  attendee: Attendee,
  eventDateId: string,
): Promise<void> => {
  const attendeeDateIds = (
    await repos.attendeeDates.listByAttendeeIds({ attendeeIds: [attendee.id] })
  ).map((link) => link.eventDateId);
  if (!attendeeDateIds.includes(eventDateId)) {
    throw new ApiError(
      "ASSIGNED_ITEM_DATE_UNAVAILABLE",
      "Event date is not one of the attendee's dates",
      { path: ["eventDateId"] },
    );
  }
};

/**
 * Date-scoping gate. A `not_date_specific` item accepts no `event_date_id`; a
 * `specific_dates` item accepts only an event date of the same event that is one
 * of its targeted dates. Independently of item mode, any non-null `event_date_id`
 * must be one of the attendee's selected dates — an attendee can never receive an
 * item pinned to a date they do not attend.
 */
export const assertEventDateAllowed = async (
  repos: Repositories,
  item: Item,
  attendee: Attendee,
  eventDateId: string | null,
): Promise<void> => {
  // Universal guard: a pinned date must be one the attendee actually attends.
  // Runs before the mode-specific checks and is future-proof if a date is ever
  // pinned on a global item.
  if (eventDateId !== null) {
    await assertEventDateBelongsToAttendee(repos, attendee, eventDateId);
  }

  if (item.appliesToMode === "not_date_specific") {
    assertAssignedEventDateAllowedByScope({
      appliesToMode: item.appliesToMode,
      eventDateId,
      allowedEventDateIds: [],
      path: ["eventDateId"],
    });
    return;
  }

  if (eventDateId === null) {
    assertAssignedEventDateAllowedByScope({
      appliesToMode: item.appliesToMode,
      eventDateId,
      allowedEventDateIds: [],
      path: ["eventDateId"],
    });
    return;
  }

  const eventDate = await repos.eventDates.findById(eventDateId);
  if (
    !eventDate ||
    eventDate.eventId !== attendee.eventId ||
    eventDate.workspaceId !== attendee.workspaceId
  ) {
    throw new ApiError(
      "ASSIGNED_ITEM_DATE_UNAVAILABLE",
      "Event date is not valid for this event",
      {
        path: ["eventDateId"],
      },
    );
  }

  const itemDates = await repos.itemDates.listByItemIds({ itemIds: [item.id] });
  assertAssignedEventDateAllowedByScope({
    appliesToMode: item.appliesToMode,
    eventDateId,
    allowedEventDateIds: itemDates.map((row) => row.eventDateId),
    path: ["eventDateId"],
  });
};

export const assertAssignedItemsAvailableForGuestlist = async (args: {
  repos: Repositories;
  attendeeId: string;
  targetGuestlistId: string;
  path?: string[];
}): Promise<void> => {
  const assignedRows = await args.repos.assignedItems.listByAttendeeIds({
    attendeeIds: [args.attendeeId],
  });
  if (assignedRows.length === 0) return;

  const itemIds = [...new Set(assignedRows.map((row) => row.itemId))];
  const [items, targetLinks] = await Promise.all([
    args.repos.items.findByIds({ ids: itemIds }),
    args.repos.itemGuestlists.listByItemIds({ itemIds }),
  ]);
  const itemsById = new Map(items.map((item) => [item.id, item]));
  const targetIdsByItemId = new Map<string, string[]>();
  for (const link of targetLinks) {
    const ids = targetIdsByItemId.get(link.itemId) ?? [];
    ids.push(link.guestlistId);
    targetIdsByItemId.set(link.itemId, ids);
  }

  for (const row of assignedRows) {
    const item = itemsById.get(row.itemId);
    if (!item || item.deletedAt !== null) continue;
    assertGuestlistTargetsAllow(
      targetIdsByItemId.get(item.id) ?? [],
      args.targetGuestlistId,
      args.path ?? ["guestlistId"],
    );
  }
};
