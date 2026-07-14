import { z } from "zod";
import type { OutboxOperationType, outboxOperations } from "@/db/schema";
import { AppError } from "@/lib/app-error";

export type { OutboxOperationType } from "@/db/schema";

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

export type CheckInPayload = {
  eventDateId: string | null;
  /** Exact local row removed by an optimistic undo; used only for discard. */
  baselineCheckIn?: {
    id: string;
    checkedInAt: string;
    checkedInByName: string | null;
    pending: number;
  };
};

/**
 * Pre-edit snapshot of the fields an update touched, plus the server version
 * the edit was based on — the anchor for conflict detection.
 */
export type BaselineSnapshot = {
  baseVersion: number | null;
  fields: Partial<AttendeeUpdatePayload>;
};

export type OutboxRow = typeof outboxOperations.$inferSelect;

const customFieldValueSchema = z
  .object({ customFieldId: z.string().min(1), value: z.unknown() })
  .strict();

const updatePayloadSchema = z
  .object({
    name: z.string().optional(),
    email: z.string().nullable().optional(),
    guestlistId: z.string().min(1).optional(),
    eventDateIds: z.array(z.string().min(1)).optional(),
    customFieldValues: z.array(customFieldValueSchema).optional(),
  })
  .strict();

const payloadSchemas = {
  ATTENDEE_CREATE: z
    .object({
      guestlistId: z.string().min(1),
      name: z.string(),
      email: z.string().optional(),
      eventDateIds: z.array(z.string().min(1)),
      customFieldValues: z.array(customFieldValueSchema),
    })
    .strict(),
  ATTENDEE_UPDATE: updatePayloadSchema,
  // Un-deletes the server row before queued edits replay (deletion conflicts
  // resolved as keep-local). Carries no data; restoreAttendee is idempotent.
  ATTENDEE_RESTORE: z.object({}).strict(),
  // Floor approval decisions. No data — approve/decline are idempotent on the
  // attendee (server no-ops at the target status). Dispatched without
  // includeItems, so declining never touches issued items.
  ATTENDEE_APPROVE: z.object({}).strict(),
  ATTENDEE_DECLINE: z.object({}).strict(),
  CHECK_IN: z.object({ eventDateId: z.string().min(1).nullable() }).strict(),
  CHECK_IN_UNDO: z
    .object({
      eventDateId: z.string().min(1).nullable(),
      baselineCheckIn: z
        .object({
          id: z.string().min(1),
          checkedInAt: z.iso.datetime(),
          checkedInByName: z.string().nullable(),
          pending: z.number().int().min(0).max(1),
        })
        .strict()
        .optional(),
    })
    .strict(),
} satisfies Record<OutboxOperationType, z.ZodType>;

const baselineSchema = z
  .object({
    baseVersion: z.number().int().nonnegative().nullable(),
    fields: updatePayloadSchema,
  })
  .strict();

const corruptOutbox = (row: OutboxRow, cause?: unknown): AppError =>
  new AppError({
    category: "localDbFailure",
    code: "CORRUPT_OUTBOX_DATA",
    message: "This saved change is damaged and needs attention",
    details: { reason: "CORRUPT_OUTBOX_DATA", operation: row.type },
    cause,
  });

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
    case "ATTENDEE_RESTORE":
    case "ATTENDEE_APPROVE":
    case "ATTENDEE_DECLINE":
      return `${type}:${entityLocalId}`;
    case "CHECK_IN":
    case "CHECK_IN_UNDO":
      return `${type}:${entityLocalId}:${eventDateId ?? ""}`;
  }
};

export const parsePayload = <T>(row: OutboxRow): T => {
  try {
    const parsed = payloadSchemas[row.type].safeParse(
      JSON.parse(row.payloadJson),
    );
    if (!parsed.success) throw corruptOutbox(row, parsed.error);
    return parsed.data as T;
  } catch (cause) {
    if (cause instanceof AppError) throw cause;
    throw corruptOutbox(row, cause);
  }
};

export const parseBaseline = (row: OutboxRow): BaselineSnapshot | null => {
  if (row.baselineJson === null) return null;
  try {
    const parsed = baselineSchema.safeParse(JSON.parse(row.baselineJson));
    if (!parsed.success) throw corruptOutbox(row, parsed.error);
    return parsed.data as BaselineSnapshot;
  } catch (cause) {
    if (cause instanceof AppError) throw cause;
    throw corruptOutbox(row, cause);
  }
};
