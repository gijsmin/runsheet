import { useTranslation } from "@runsheet/i18n";
import { useSidebar } from "@runsheet/ui/components/ui/sidebar";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useAssignedItemMutations } from "@/modules/attendees/api/use-assigned-item-mutations";
import { useAttendeeMutations } from "@/modules/attendees/api/use-attendee-mutations";
import { useAttendeeRemarkMutations } from "@/modules/attendees/api/use-attendee-remark-mutations";
import { useAttendeesList } from "@/modules/attendees/api/use-attendees-list";
import { useRelatedAttendeeMutations } from "@/modules/attendees/api/use-related-attendee-mutations";
import { AttendeeDetailMessage } from "@/modules/attendees/components/attendee-detail-page/attendee-detail-states";
import {
  CreateAttendeePage,
  type CreatedAttendee,
} from "@/modules/attendees/components/create-attendee-page/create-attendee-page";
import {
  toAssignableItemOption,
  toEventDateOptions,
} from "@/modules/attendees/lib/assigned-items-display";
import { getActiveCustomFields } from "@/modules/attendees/lib/attendee-form-model";
import type { AttendeeListSearch } from "@/modules/attendees/lib/attendee-list-search";
import {
  ALL_GUESTLISTS_SLUG,
  ATTENDEES_DETAIL_TO,
  ATTENDEES_LIST_TO,
} from "@/modules/attendees/lib/attendee-routes";
import { filterAttendeeAssignableItems } from "@/modules/attendees/lib/eligible-items";
import {
  getDefaultAttendeeEventDateIds,
  getEventDateMode,
} from "@/modules/attendees/lib/event-date-behavior";
import { guestlistRouteTitle } from "@/modules/attendees/lib/guestlist-route-title";
import { getAttendeePermissions } from "@/modules/attendees/lib/permissions";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useGuestlists } from "@/modules/guestlists/api/use-guestlists";
import { useEventItemsQuery } from "@/modules/items/api/use-event-items-query";

export type CreateAttendeeRoutePageProps = {
  workspaceSlug: string;
  eventSlug: string;
  /** Guestlist scope slug the create page was opened from ("all" or a slug). */
  guestlistSlug: string;
  /** List filters carried back to the list. */
  search: AttendeeListSearch;
};

/**
 * Route container for the dedicated Create Attendee page. Owns the selected
 * guestlist + attendee-date state (which drive the custom-field editor and the
 * eligible-item matrix), loads same-event related candidates, supplies the
 * create + follow-up mutations, and wires Back/Cancel/Created navigation.
 * Renders inside the event shell (`workspace` surface) so the sidebar stays
 * visible. Backend authorization stays the source of truth.
 */
export const CreateAttendeeRoutePage = ({
  workspaceSlug,
  eventSlug,
  guestlistSlug,
  search,
}: CreateAttendeeRoutePageProps) => {
  const t = useTranslation();
  const navigate = useNavigate();
  const { setOpenMobile } = useSidebar();
  const { event, isArchived } = useActiveEvent();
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

  // Resolve the URL scope slug → guestlist id (null for the "all" scope).
  const scopedGuestlistId = useMemo(() => {
    if (guestlistSlug === ALL_GUESTLISTS_SLUG) return null;
    return (
      activeGuestlists.find((guestlist) => guestlist.slug === guestlistSlug)
        ?.id ?? null
    );
  }, [activeGuestlists, guestlistSlug]);

  const [selectedGuestlistId, setSelectedGuestlistId] = useState(
    scopedGuestlistId ?? "",
  );
  // Adopt the resolved scope / first active guestlist once they load.
  useEffect(() => {
    if (selectedGuestlistId.length > 0) return;
    const next = scopedGuestlistId ?? activeGuestlists[0]?.id;
    if (next) setSelectedGuestlistId(next);
  }, [activeGuestlists, scopedGuestlistId, selectedGuestlistId]);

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
  // Single-date events implicitly attend their only date; multi-date events
  // start empty so the operator makes an explicit choice (server enforces the
  // same). See getDefaultAttendeeEventDateIds.
  const [selectedEventDateIds, setSelectedEventDateIds] = useState<string[]>(
    () => getDefaultAttendeeEventDateIds(getEventDateMode(eventDateOptions)),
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

  const backLabel =
    guestlistSlug === ALL_GUESTLISTS_SLUG
      ? t("attendees.detail.page.backToAttendees")
      : t("attendees.detail.page.backToList", {
          name: guestlistRouteTitle(guestlistSlug),
        });

  const goToList = () => {
    void navigate({
      to: ATTENDEES_LIST_TO,
      params: { workspaceSlug, eventSlug, guestlistSlug },
      search,
    });
  };

  // Create is read-only on an archived event (backend stays authoritative).
  if (!permissions.canCreate || isArchived) {
    return (
      <AttendeeDetailMessage
        title={t("attendees.detail.page.accessDeniedTitle")}
        description={t("attendees.detail.page.accessDeniedDescription")}
        backLabel={backLabel}
        onBack={goToList}
      />
    );
  }

  return (
    <CreateAttendeePage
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
      backLabel={backLabel}
      createAttendee={mutations.createAttendee}
      assignItem={assignedItemMutations.assignItem}
      addRelatedAttendee={relatedMutations.addRelatedAttendee}
      createAttendeeRemark={remarkMutations.createAttendeeRemark}
      onSelectGuestlist={setSelectedGuestlistId}
      onBack={goToList}
      onCancel={goToList}
      onCreated={(attendee: CreatedAttendee) => {
        void navigate({
          to: ATTENDEES_DETAIL_TO,
          params: {
            workspaceSlug,
            eventSlug,
            guestlistSlug: attendee.guestlist.slug,
            attendeeId: attendee.displayId,
            tab: undefined,
          },
          search,
        });
      }}
      onRequestMenu={() => setOpenMobile(true)}
    />
  );
};
