import { createContext, type ReactNode, useContext, useMemo } from "react";
import type { EventBySlugQuery } from "@/graphql/queries/event-by-slug";
import type { ResultOf } from "@/lib/graphql";

export type ActiveEvent = NonNullable<
  ResultOf<typeof EventBySlugQuery>["eventBySlug"]
>;

type EventContextValue = {
  event: ActiveEvent;
  workspaceSlug: string;
  isArchived: boolean;
};

const EventContext = createContext<EventContextValue | null>(null);

/** Provides the active event for `$eventSlug` routes; `event.id` is the canonical UUID for child queries/mutations (slug is routing-only). */
export const EventProvider = ({
  children,
  event,
  workspaceSlug,
}: {
  children: ReactNode;
  event: ActiveEvent;
  workspaceSlug: string;
}) => {
  const value = useMemo<EventContextValue>(
    () => ({ event, workspaceSlug, isArchived: event.status === "ARCHIVED" }),
    [event, workspaceSlug],
  );
  return (
    <EventContext.Provider value={value}>{children}</EventContext.Provider>
  );
};

/** Returns the active event resolved by the event shell route. */
export const useActiveEvent = (): EventContextValue => {
  const context = useContext(EventContext);
  if (!context) {
    throw new Error("useActiveEvent must be used within EventProvider");
  }
  return context;
};
