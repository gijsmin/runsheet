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
 * Payload of ATTENDEE_APPROVE / ATTENDEE_DECLINE. When the decision includes
 * items, `markedUnitIds` are the pending units it optimistically flipped —
 * the ack clears their intent so the server's rows can land, and a discard
 * restores them to pending. `previousStatus` is the attendee status before
 * the FIRST decision in a supersede chain, so a discard rolls all the way back.
 */
export type AttendeeDecisionPayload = {
  includeItems: boolean;
  markedUnitIds: readonly string[];
  previousStatus: "PENDING" | "APPROVED" | "DECLINED";
};

/**
 * Payload of ITEM_ASSIGN. `unitLocalIds` are the client-side rows this assign
 * materialized: they hold the operator's optimistic quantity until the server's
 * real units land, at which point the ack deletes them.
 */
export type ItemAssignPayload = {
  itemId: string;
  eventDateId: string | null;
  quantity: number;
  approvalIntent: "PENDING_REVIEW" | "APPROVED" | null;
  unitLocalIds: readonly string[];
};

/**
 * Payload of every other item operation. These address SERVER unit ids — a unit
 * still awaiting its assign has none, which is why the UI won't let you issue or
 * approve one.
 */
export type ItemUnitsPayload = { unitIds: readonly string[] };

/**
 * Payload of REMARK_CREATE. `remarkLocalId` is the placeholder row this
 * compose materialized; the ack drops it and adopts the server's remarks.
 */
export type RemarkCreatePayload = {
  remarkLocalId: string;
  body: string;
};

/** Payload of REMARK_UPDATE — targets a SERVER remark id, absolute body. */
export type RemarkUpdatePayload = {
  remarkServerId: string;
  body: string;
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

const itemUnitsSchema = z
  .object({ unitIds: z.array(z.string().min(1)).min(1) })
  .strict();

const attendeeDecisionSchema = z
  .object({
    includeItems: z.boolean(),
    markedUnitIds: z.array(z.string().min(1)),
    previousStatus: z.enum(["PENDING", "APPROVED", "DECLINED"]),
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
  // Floor approval decisions — idempotent on the attendee (server no-ops at
  // the target status). `includeItems` extends the decision to the attendee's
  // PENDING item units in the same server transaction (approved/issued items
  // are never touched), matching the dashboard's combined decision.
  ATTENDEE_APPROVE: attendeeDecisionSchema,
  ATTENDEE_DECLINE: attendeeDecisionSchema,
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
  // The only item mutation that isn't idempotent server-side, hence the
  // clientOperationId the transport sends with it.
  ITEM_ASSIGN: z
    .object({
      itemId: z.string().min(1),
      eventDateId: z.string().min(1).nullable(),
      quantity: z.number().int().min(1).max(250),
      approvalIntent: z.enum(["PENDING_REVIEW", "APPROVED"]).nullable(),
      unitLocalIds: z.array(z.string().min(1)).min(1),
    })
    .strict(),
  ITEM_REMOVE: itemUnitsSchema,
  // Approve/decline no-op at the target status; the plural issue/undo-issue skip
  // ineligible rows. All are receipt-backed: the transport sends the operation's
  // idempotency key so a lost-response retry can't replay a later-opposite change.
  ITEM_APPROVE: itemUnitsSchema,
  ITEM_DECLINE: itemUnitsSchema,
  // Quantity decrease on approved units (dashboard parity). Receipt-backed and
  // a no-op at the target status, so replays converge.
  ITEM_REVOKE: itemUnitsSchema,
  ITEM_ISSUE: itemUnitsSchema,
  ITEM_UNDO_ISSUE: itemUnitsSchema,
  // Create duplicates on a blind replay, so its transport call carries the
  // operation's idempotency key; update is an absolute body and converges.
  REMARK_CREATE: z
    .object({ remarkLocalId: z.string().min(1), body: z.string().min(1) })
    .strict(),
  REMARK_UPDATE: z
    .object({ remarkServerId: z.string().min(1), body: z.string().min(1) })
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
  /**
   * Check-in: the event date. Item operations: `${itemId}:${eventDateId}`, the
   * grouped row's identity — so a burst of taps on one row's stepper coalesces
   * into a single operation instead of a queue of one-unit sends.
   */
  scope?: string | null,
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
    case "ITEM_ASSIGN":
    case "ITEM_REMOVE":
    case "ITEM_APPROVE":
    case "ITEM_DECLINE":
    case "ITEM_REVOKE":
    case "ITEM_ISSUE":
    case "ITEM_UNDO_ISSUE":
    // Remark operations key on the individual remark, so edits to one remark
    // coalesce while different remarks queue independently.
    case "REMARK_CREATE":
    case "REMARK_UPDATE":
      return `${type}:${entityLocalId}:${scope ?? ""}`;
  }
};

/** The grouped row an item operation belongs to; pairs with `operationKeyFor`. */
export const itemGroupScope = (
  itemId: string,
  eventDateId: string | null,
): string => `${itemId}:${eventDateId ?? ""}`;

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
