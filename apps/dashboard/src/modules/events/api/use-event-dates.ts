import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation } from "urql";
import { CreateEventDateMutation } from "@/graphql/mutations/create-event-date";
import { RemoveEventDateMutation } from "@/graphql/mutations/remove-event-date";
import { UpdateEventDateMutation } from "@/graphql/mutations/update-event-date";
import { EventBySlugQuery } from "@/graphql/queries/event-by-slug";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";
import { urqlClient } from "@/lib/urql-client";
import {
  createEventDateRefreshController,
  type EventDateRefreshController,
  type EventDatesSaveStatus,
} from "@/modules/events/lib/event-date-refresh";

type CreateEventDateInput = VariablesOf<
  typeof CreateEventDateMutation
>["input"];
type UpdateEventDateInput = VariablesOf<
  typeof UpdateEventDateMutation
>["input"];

type UseEventDatesArgs = {
  eventId: string;
  workspaceSlug: string;
  eventSlug: string;
};

/** Trailing-edge window so a burst of inline-row commits refetches `EventBySlug` once. */
const REFRESH_DEBOUNCE_MS = 200;
/** How long the card "Saved" tag stays visible, mirroring field autosave. */
const SAVED_VISIBLE_MS = 1800;

/**
 * Owns the event-date editing mutations (create/update/remove). Event dates are
 * managed through their own operations — not as `updateEvent` fields — so after
 * each change the shell `EventBySlug` query is refreshed (network-only) to keep
 * the route context's `dates` list in sync. Inline-row editing produces bursts,
 * so the refresh is coalesced on a trailing-edge debounce and a save controller
 * exposes a stable `saveStatus` for the card tag (per `0025` task 05).
 */
export const useEventDates = ({
  eventId,
  workspaceSlug,
  eventSlug,
}: UseEventDatesArgs) => {
  const [, executeCreate] = useMutation(CreateEventDateMutation);
  const [, executeUpdate] = useMutation(UpdateEventDateMutation);
  const [, executeRemove] = useMutation(RemoveEventDateMutation);
  const [saveStatus, setSaveStatus] = useState<EventDatesSaveStatus>("idle");

  const refreshEvent = useCallback(
    () =>
      urqlClient
        .query(
          EventBySlugQuery,
          { workspaceSlug, eventSlug },
          { requestPolicy: "network-only" },
        )
        .toPromise(),
    [eventSlug, workspaceSlug],
  );

  // Keep the controller stable across renders but always refresh the latest slug.
  const refreshRef = useRef(refreshEvent);
  useEffect(() => {
    refreshRef.current = refreshEvent;
  }, [refreshEvent]);

  const controllerRef = useRef<EventDateRefreshController | null>(null);
  if (controllerRef.current === null) {
    controllerRef.current = createEventDateRefreshController({
      delayMs: REFRESH_DEBOUNCE_MS,
      savedVisibleMs: SAVED_VISIBLE_MS,
      // A failed background refresh leaves context briefly stale; the next
      // mutation refreshes again, so it is intentionally swallowed here.
      refresh: () => void refreshRef.current().catch(() => undefined),
      notify: () => setSaveStatus(controllerRef.current?.status() ?? "idle"),
    });
  }
  const controller = controllerRef.current;

  // Cancel any pending refresh when the target event changes or on unmount.
  useEffect(() => () => controller.cancel(), [controller, eventId, eventSlug]);

  const createDate = useCallback(
    async (input: CreateEventDateInput) => {
      controller.beginMutation();
      try {
        const created = await executeCreate({ eventId, input }).then(
          unwrapMutationPayload((data) => data?.createEventDate),
        );
        controller.endMutation("success");
        return created;
      } catch (error) {
        controller.endMutation("error");
        throw error;
      }
    },
    [controller, eventId, executeCreate],
  );

  const updateDate = useCallback(
    async (eventDateId: string, input: UpdateEventDateInput) => {
      controller.beginMutation();
      try {
        const updated = await executeUpdate({ eventDateId, input }).then(
          unwrapMutationPayload((data) => data?.updateEventDate),
        );
        controller.endMutation("success");
        return updated;
      } catch (error) {
        controller.endMutation("error");
        throw error;
      }
    },
    [controller, executeUpdate],
  );

  const removeDate = useCallback(
    async (eventDateId: string) => {
      controller.beginMutation();
      try {
        const removedId = await executeRemove({ eventDateId }).then(
          unwrapMutationPayload((data) => data?.removeEventDate),
        );
        controller.endMutation("success");
        return removedId;
      } catch (error) {
        controller.endMutation("error");
        throw error;
      }
    },
    [controller, executeRemove],
  );

  return { createDate, updateDate, removeDate, saveStatus };
};
