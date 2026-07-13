import { asc, eq } from "drizzle-orm";
import { useEffect, useState } from "react";
import { eventDates } from "@/db/schema";
import { useLocalQuery } from "@/db/use-local-query";
import type { AppError } from "@/lib/app-error";
import {
  type AttendeeDetailModel,
  getAttendeeDetail,
} from "../repositories/attendee-repository";

export type EventDateRow = {
  id: string;
  startsAt: string;
  endsAt: string;
  name: string | null;
};

export type AttendeeDetailState = {
  detail: AttendeeDetailModel | null | undefined;
  dates: readonly EventDateRow[];
  error: AppError | null;
  reload: () => void;
};

/** Attendee detail + the event's dates, straight from SQLite. */
export const useAttendeeDetail = (localId: string): AttendeeDetailState => {
  // The invalidation scope is event-keyed, and the event id is only known
  // after the first read — subscribe in a second phase once it lands.
  const [scopeEventId, setScopeEventId] = useState<string | null>(null);

  const query = useLocalQuery(
    (db) => {
      const detail = getAttendeeDetail(db, localId);
      const dates = detail
        ? db
            .select({
              id: eventDates.id,
              startsAt: eventDates.startsAt,
              endsAt: eventDates.endsAt,
              name: eventDates.name,
            })
            .from(eventDates)
            .where(eq(eventDates.eventId, detail.eventId))
            .orderBy(asc(eventDates.startsAt))
            .all()
        : [];
      return { detail, dates };
    },
    [localId],
    scopeEventId ? [`attendees:${scopeEventId}`] : [],
  );

  const detailEventId = query.data?.detail?.eventId ?? null;
  useEffect(() => {
    if (detailEventId && detailEventId !== scopeEventId) {
      setScopeEventId(detailEventId);
    }
  }, [detailEventId, scopeEventId]);

  return {
    detail: query.data?.detail,
    dates: query.data?.dates ?? [],
    error: query.error,
    reload: query.reload,
  };
};
