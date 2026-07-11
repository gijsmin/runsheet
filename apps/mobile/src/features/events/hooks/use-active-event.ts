import { useCallback } from "react";
import { getDb } from "@/db/client";
import { emitInvalidation } from "@/db/invalidation";
import { useLocalQuery } from "@/db/use-local-query";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import type { LocalEvent } from "../event.types";
import { resolveDefaultEventId } from "../lib/event-selection";
import {
  getSelectedEventId,
  listLocalEvents,
  setSelectedEventId,
} from "../repositories/event-repository";

export type ActiveEventState = {
  events: readonly LocalEvent[];
  activeEvent: LocalEvent | null;
  selectEvent: (eventId: string) => void;
};

/**
 * Active event context for the attendee tab: an explicit per-workspace choice
 * persists in SQLite; otherwise the default resolution (current → nearest
 * upcoming) applies. Selection is workspace-scoped and survives restarts.
 */
export const useActiveEvent = (): ActiveEventState => {
  const { workspace } = useActiveWorkspace();
  const workspaceId = workspace?.id ?? null;

  const eventsQuery = useLocalQuery(
    (db) => (workspaceId ? listLocalEvents(db, workspaceId) : []),
    [workspaceId],
    workspaceId ? [`events:${workspaceId}`] : [],
  );
  const selectedQuery = useLocalQuery(
    (db) => (workspaceId ? getSelectedEventId(db, workspaceId) : null),
    [workspaceId],
    workspaceId ? [`events:${workspaceId}`] : [],
  );

  const events = eventsQuery.data ?? [];
  const selectedId = selectedQuery.data ?? null;
  const activeEventId =
    selectedId && events.some((event) => event.id === selectedId)
      ? selectedId
      : resolveDefaultEventId(events);
  const activeEvent =
    events.find((event) => event.id === activeEventId) ?? null;

  const selectEvent = useCallback(
    (eventId: string) => {
      if (!workspaceId) return;
      setSelectedEventId(getDb(), workspaceId, eventId);
      emitInvalidation(`events:${workspaceId}`);
    },
    [workspaceId],
  );

  return { events, activeEvent, selectEvent };
};
