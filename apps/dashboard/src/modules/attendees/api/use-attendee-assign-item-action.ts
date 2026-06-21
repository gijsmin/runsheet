import { useTranslation } from "@runsheet/i18n";
import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useAssignedItemMutations } from "@/modules/attendees/api/use-assigned-item-mutations";
import { toAssignableItemOption } from "@/modules/attendees/lib/assigned-items-display";
import { mapAssignedItemMutationErrorKey } from "@/modules/attendees/lib/assigned-items-errors";
import {
  type AssignSpec,
  approvalIntentForStatus,
} from "@/modules/attendees/lib/assigned-items-orchestration";
import { filterAttendeeAssignableItems } from "@/modules/attendees/lib/eligible-items";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useEventItemsQuery } from "@/modules/items/api/use-event-items-query";

/**
 * Backs the assign flows (the attendee-detail dialog and the check-in inline
 * row) with the real assign action: loads the event's items, narrows them to
 * the attendee's guestlist
 * (`filterAttendeeAssignableItems` → `toAssignableItemOption`), and turns each
 * dialog `AssignSpec` into an `assignItem` mutation. One toast + refetch per
 * dialog submission; a ref guard blocks concurrent submits. Mirrors the
 * mutation/error/refetch pattern of `useAttendeeDetailItemActions`.
 */
export const useAttendeeAssignItemAction = ({
  attendeeId,
  guestlistId,
  attendeeEventDateIds,
  canAssign,
  refetch,
}: {
  /** Canonical attendee UUID (assign target). */
  attendeeId: string;
  /** The attendee's guestlist id — scopes the eligible item list. */
  guestlistId: string;
  /** The attendee's selected event date ids — scopes assignable items + offered dates. */
  attendeeEventDateIds: readonly string[];
  /** `item.assign` — gates the item query (paused when false). */
  canAssign: boolean;
  /** Refetch the detail + activity queries after a submission. */
  refetch: () => void;
}) => {
  const t = useTranslation();
  const { event, workspaceSlug } = useActiveEvent();
  const mutations = useAssignedItemMutations();
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);

  const [itemsResult] = useEventItemsQuery({
    workspaceSlug,
    eventSlug: event.slug,
    eventId: event.id,
    pause: !canAssign,
  });

  const eligibleItems = useMemo(() => {
    if (!guestlistId) return [];
    const attendeeDateSet = new Set(attendeeEventDateIds);
    return filterAttendeeAssignableItems(
      itemsResult.data?.eventBySlug?.items ?? [],
      guestlistId,
      attendeeEventDateIds,
    ).map((item) => {
      const option = toAssignableItemOption(item, event.timezone);
      // Offer only dates the attendee actually attends, so the dialog can't pick
      // a date the server would reject.
      return option.supportsDates
        ? {
            ...option,
            dates: option.dates.filter((date) => attendeeDateSet.has(date.id)),
          }
        : option;
    });
  }, [
    itemsResult.data?.eventBySlug?.items,
    guestlistId,
    attendeeEventDateIds,
    event.timezone,
  ]);

  const assign = useCallback(
    async (specs: AssignSpec[]): Promise<boolean> => {
      if (busyRef.current || specs.length === 0) return false;
      busyRef.current = true;
      setBusy(true);
      try {
        for (const spec of specs) {
          await mutations.assignItem(attendeeId, {
            itemId: spec.itemId,
            quantity: spec.quantity,
            approvalIntent: approvalIntentForStatus(spec.status),
            ...(spec.eventDateId ? { eventDateId: spec.eventDateId } : {}),
          });
        }
        toast.success(t("attendees.items.assignManySuccess"));
        return true;
      } catch (error) {
        toast.error(t(mapAssignedItemMutationErrorKey(error)));
        return false;
      } finally {
        busyRef.current = false;
        setBusy(false);
        refetch();
      }
    },
    [attendeeId, mutations, refetch, t],
  );

  return { eligibleItems, busy, assign };
};
