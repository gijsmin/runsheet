import type { OutboxOperationType, outboxOperations } from "@/db/schema";

export type { OutboxOperationType } from "@/db/schema";

export type OutboxStatus = "pending" | "inflight" | "needs_review" | "failed";

/** Payload of ATTENDEE_CREATE — mirrors CreateAttendeeInput minus server-only fields. */
export type AttendeeCreatePayload = {
  guestlistId: string;
  name: string;
  email?: string;
  eventDateIds: readonly string[];
  customFieldValues: readonly { customFieldId: string; value: unknown }[];
};

/** Patch-style payload of ATTENDEE_UPDATE — only touched fields present. */
export type AttendeeUpdatePayload = {
  name?: string;
  email?: string | null;
  guestlistId?: string;
  eventDateIds?: readonly string[];
  customFieldValues?: readonly { customFieldId: string; value: unknown }[];
};

export type CheckInPayload = { eventDateId: string | null };

/**
 * Pre-edit snapshot of the fields an update touched, plus the server version
 * the edit was based on — the anchor for conflict detection.
 */
export type BaselineSnapshot = {
  baseVersion: number | null;
  fields: Partial<AttendeeUpdatePayload>;
};

export type OutboxRow = typeof outboxOperations.$inferSelect;

/**
 * Logical action key. One ACTIVE (pending/inflight) op per key — the durable
 * half of double-tap protection. Updates coalesce, so entity-level keys.
 */
export const operationKeyFor = (
  type: OutboxOperationType,
  entityLocalId: string,
  eventDateId?: string | null,
): string => {
  switch (type) {
    case "ATTENDEE_CREATE":
    case "ATTENDEE_UPDATE":
      return `${type}:${entityLocalId}`;
    case "CHECK_IN":
    case "CHECK_IN_UNDO":
      return `${type}:${entityLocalId}:${eventDateId ?? ""}`;
  }
};

export const parsePayload = <T>(row: OutboxRow): T =>
  JSON.parse(row.payloadJson) as T;

export const parseBaseline = (row: OutboxRow): BaselineSnapshot | null =>
  row.baselineJson === null
    ? null
    : (JSON.parse(row.baselineJson) as BaselineSnapshot);
