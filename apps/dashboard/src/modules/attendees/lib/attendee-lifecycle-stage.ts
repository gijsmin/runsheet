import type { TranslationKey } from "@runsheet/i18n";

/**
 * Presentational tone for the attendee's derived lifecycle stage. `checked-in`
 * and `issued` are derived states (an active check-in / all issuable items
 * issued), never the stored attendee status (`pending`/`approved`/`declined`).
 */
export type LifecycleTone =
  | "pending"
  | "approved"
  | "declined"
  | "issued"
  | "checked-in";

/**
 * The server-computed `Attendee.lifecycleStage` enum (spec 0035). Precedence is
 * resolved on the backend, so the client only maps the stage to a tone + label —
 * it never re-derives precedence. The backend also reflects only the signals the
 * viewer may see (e.g. `CHECKED_IN` requires `checkin.view`).
 */
export type AttendeeLifecycleStage =
  | "PENDING"
  | "APPROVED"
  | "DECLINED"
  | "ISSUED"
  | "CHECKED_IN";

const STAGE_TONE: Record<AttendeeLifecycleStage, LifecycleTone> = {
  PENDING: "pending",
  APPROVED: "approved",
  DECLINED: "declined",
  ISSUED: "issued",
  CHECKED_IN: "checked-in",
};

const STAGE_LABEL_KEY: Record<AttendeeLifecycleStage, TranslationKey> = {
  PENDING: "attendees.status.pending",
  APPROVED: "attendees.status.approved",
  DECLINED: "attendees.status.declined",
  ISSUED: "attendees.status.issued",
  CHECKED_IN: "attendees.status.checkedIn",
};

export const lifecycleStageTone = (
  stage: AttendeeLifecycleStage,
): LifecycleTone => STAGE_TONE[stage];

export const lifecycleStageLabelKey = (
  stage: AttendeeLifecycleStage,
): TranslationKey => STAGE_LABEL_KEY[stage];
