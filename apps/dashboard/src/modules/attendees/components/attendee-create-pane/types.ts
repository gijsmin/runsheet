import type { AttendeeRelationType } from "@runsheet/validation";

/**
 * Client-side staged rows for the create pane. Until the attendee exists these
 * live in local state; on submit they are persisted (Phase 1: via the existing
 * `assignItem` / `addRelatedAttendee` follow-up mutations; Phase 2: folded into
 * one atomic `createAttendee`). `tempId` is a client-only key for list
 * rendering and removal — never sent to the API.
 */
export type StagedAssignedItem = {
  tempId: string;
  itemId: string;
  /** Display name of the chosen item (for the row title). */
  name: string;
  /** Category label for the row subline (humanized `ItemCategory`). */
  category: string | null;
  icon: string | null;
  color: string | null;
  /** Event-date scope, or null for a whole-event assignment. */
  eventDateId: string | null;
  /** Display label for the chosen date (null = whole event). */
  eventDateLabel: string | null;
  quantity: number;
};

export type StagedRelation = {
  tempId: string;
  relatedAttendeeId: string;
  name: string;
  displayId: string;
  /** Controlled relation key, or null when none is chosen yet. */
  relationType: AttendeeRelationType | null;
};
