import { useMemo } from "react";
import {
  ATTENDEE_DETAIL_SAMPLE,
  type AttendeeDetailData,
} from "./attendee-detail-page-sample-data";

export type AttendeeDetailPageModel = {
  /** The presentational view model for the page. */
  data: AttendeeDetailData;
};

export type AttendeeDetailPageModelArgs = {
  /** Attendee identifier from the route (display id or canonical id). */
  attendeeId: string;
};

/**
 * View-model adapter for the full-page attendee detail route.
 *
 * MOCK BOUNDARY — this is the single seam between the route and the data layer.
 * It currently returns the approved static fixture (the same content the
 * Storybook stories render) so the live route matches the visual baseline,
 * because there is no API yet that produces this exact full-page shape.
 *
 * To wire real data, replace the body with a mapping from an
 * `AttendeeDetailRecord` (via `useAttendeeDetail` / `useAttendeeByDisplayId`)
 * to `AttendeeDetailData`. The presentational `AttendeeDetailPage` and the
 * route container stay unchanged across that swap. Until then `attendeeId` is
 * unused except as the cache key for the eventual lookup.
 */
export const useAttendeeDetailPageModel = ({
  attendeeId,
}: AttendeeDetailPageModelArgs): AttendeeDetailPageModel =>
  useMemo<AttendeeDetailPageModel>(
    () => ({ data: ATTENDEE_DETAIL_SAMPLE }),
    // The mock ignores `attendeeId`; the real lookup will key on it.
    [attendeeId],
  );
