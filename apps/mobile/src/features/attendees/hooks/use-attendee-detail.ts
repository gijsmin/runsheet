import { and, asc, eq } from "drizzle-orm";
import { eventDates } from "@/db/schema";
import { useLocalQuery } from "@/db/use-local-query";
import type { AppError } from "@/lib/app-error";
import {
  type AttendeeDetailModel,
  type AttendeeDetailScope,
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

/** Attendee detail + dates, restricted to the active account/workspace/event. */
export const useAttendeeDetail = (
  localId: string,
  scope: AttendeeDetailScope | null,
): AttendeeDetailState => {
  const scopeKey = scope
    ? `${scope.accountId}:${scope.workspaceId}:${scope.eventId}`
    : null;
  const query = useLocalQuery(
    (db) => {
      const detail = scope ? getAttendeeDetail(db, localId, scope) : null;
      const dates = detail
        ? db
            .select({
              id: eventDates.id,
              startsAt: eventDates.startsAt,
              endsAt: eventDates.endsAt,
              name: eventDates.name,
            })
            .from(eventDates)
            .where(
              and(
                eq(eventDates.workspaceId, scope?.workspaceId ?? ""),
                eq(eventDates.eventId, detail.eventId),
              ),
            )
            .orderBy(asc(eventDates.startsAt))
            .all()
        : [];
      return { scopeKey, detail, dates };
    },
    [localId, scopeKey],
    scope ? [`attendees:${scope.eventId}`] : [],
  );

  // useLocalQuery updates in an effect. Ignore one render of stale data when
  // active scope changes so an old workspace/event never flashes or acts.
  const current =
    scopeKey !== null && query.data?.scopeKey === scopeKey
      ? query.data
      : undefined;
  return {
    detail: current?.detail,
    dates: current?.dates ?? [],
    error: query.error,
    reload: query.reload,
  };
};
