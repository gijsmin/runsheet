import { useEffect, useMemo, useState } from "react";
import { useAssignedItemMutations } from "@/modules/attendees/api/use-assigned-item-mutations";
import { useAttendeeMutations } from "@/modules/attendees/api/use-attendee-mutations";
import { useAttendeeRemarkMutations } from "@/modules/attendees/api/use-attendee-remark-mutations";
import { useAttendeesList } from "@/modules/attendees/api/use-attendees-list";
import { useRelatedAttendeeMutations } from "@/modules/attendees/api/use-related-attendee-mutations";
import {
  AttendeeCreatePane,
  type AttendeeCreatePaneDraft,
  type CreatedAttendee,
} from "@/modules/attendees/components/attendee-create-pane/attendee-create-pane";
import {
  toAssignableItemOption,
  toEventDateOptions,
} from "@/modules/attendees/lib/assigned-items-display";
import { getActiveCustomFields } from "@/modules/attendees/lib/attendee-form-model";
import { filterAttendeeAssignableItems } from "@/modules/attendees/lib/eligible-items";
import { getAttendeePermissions } from "@/modules/attendees/lib/permissions";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useGuestlists } from "@/modules/guestlists/api/use-guestlists";
import { useEventItemsQuery } from "@/modules/items/api/use-event-items-query";

/**
 * Create-pane container (spec 0029 §UI Notes; the create equivalent of
 * `AttendeeDetailPane`). Owns the selected guestlist, derives that guestlist's
 * ACTIVE custom fields + eligible items, loads same-event related candidates,
 * and supplies the create + follow-up mutations. Mounted only while the create
 * pane is open, so its item/candidate queries stay paused otherwise.
 */
export const AttendeeCreatePaneContainer = ({
  defaultGuestlistId,
  onClose,
  onCreated,
  onDraftChange,
}: {
  /** Guestlist to preselect (the current list scope), if any. */
  defaultGuestlistId: string | null;
  onClose: () => void;
  onCreated: (attendee: CreatedAttendee) => void;
  onDraftChange: (draft: AttendeeCreatePaneDraft) => void;
}) => {
  const { event, workspaceSlug } = useActiveEvent();
  const eventId = event.id;
  const permissions = useMemo(
    () => getAttendeePermissions(event.permissions),
    [event.permissions],
  );

  const guestlistsQuery = useGuestlists(eventId, undefined, {
    paused: !permissions.canView,
  });
  const activeGuestlists = useMemo(
    () =>
      guestlistsQuery.guestlists
        .filter((guestlist) => guestlist.status === "ACTIVE")
        .slice()
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [guestlistsQuery.guestlists],
  );

  const [selectedGuestlistId, setSelectedGuestlistId] = useState(
    defaultGuestlistId ?? "",
  );
  // Default to the first active guestlist once they load (when the scope was
  // "all" or not yet resolved).
  useEffect(() => {
    if (selectedGuestlistId.length > 0) return;
    const first = activeGuestlists[0];
    if (first) setSelectedGuestlistId(first.id);
  }, [activeGuestlists, selectedGuestlistId]);

  const selectedGuestlist = activeGuestlists.find(
    (guestlist) => guestlist.id === selectedGuestlistId,
  );
  const activeFields = useMemo(
    () =>
      selectedGuestlist
        ? getActiveCustomFields(selectedGuestlist.customFields)
        : [],
    [selectedGuestlist],
  );
  const guestlistOptions = useMemo(
    () =>
      activeGuestlists.map((guestlist) => ({
        id: guestlist.id,
        name: guestlist.name,
      })),
    [activeGuestlists],
  );

  const eventDateOptions = useMemo(
    () => toEventDateOptions(event.dates, event.timezone),
    [event.dates, event.timezone],
  );
  // Single-date events auto-select their only date; multi-date events start
  // empty so the operator makes an explicit choice (server enforces the same).
  const [selectedEventDateIds, setSelectedEventDateIds] = useState<string[]>(
    () => (event.dates.length === 1 ? event.dates.map((date) => date.id) : []),
  );

  const [itemsResult] = useEventItemsQuery({
    workspaceSlug,
    eventSlug: event.slug,
    eventId,
    pause: !permissions.canView || !permissions.canAssignItems,
  });
  const eligibleItems = useMemo(() => {
    if (selectedGuestlistId.length === 0) return [];
    return filterAttendeeAssignableItems(
      itemsResult.data?.eventBySlug?.items ?? [],
      selectedGuestlistId,
      selectedEventDateIds,
    ).map((item) => toAssignableItemOption(item, event.timezone));
  }, [
    itemsResult.data?.eventBySlug?.items,
    selectedGuestlistId,
    selectedEventDateIds,
    event.timezone,
  ]);

  const relatedList = useAttendeesList({
    eventId,
    includeAssignedItems: false,
    pause: !permissions.canView || !permissions.canManageRelated,
  });
  const relatedCandidates = useMemo(
    () =>
      relatedList.rows.map((row) => ({
        id: row.id,
        name: row.name,
        displayId: row.displayId,
      })),
    [relatedList.rows],
  );

  const mutations = useAttendeeMutations(eventId);
  const assignedItemMutations = useAssignedItemMutations();
  const relatedMutations = useRelatedAttendeeMutations();
  const remarkMutations = useAttendeeRemarkMutations();

  return (
    <AttendeeCreatePane
      eventName={event.name}
      guestlists={guestlistOptions}
      selectedGuestlistId={selectedGuestlistId}
      guestlistName={selectedGuestlist?.name ?? ""}
      activeFields={activeFields}
      eventDateOptions={eventDateOptions}
      selectedEventDateIds={selectedEventDateIds}
      onSelectEventDates={setSelectedEventDateIds}
      eligibleItems={eligibleItems}
      relatedCandidates={relatedCandidates}
      permissions={permissions}
      createAttendee={mutations.createAttendee}
      assignItem={assignedItemMutations.assignItem}
      addRelatedAttendee={relatedMutations.addRelatedAttendee}
      createAttendeeRemark={remarkMutations.createAttendeeRemark}
      onSelectGuestlist={setSelectedGuestlistId}
      onClose={onClose}
      onCreated={onCreated}
      onDraftChange={onDraftChange}
    />
  );
};
