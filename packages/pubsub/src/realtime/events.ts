import { randomUUID } from "node:crypto";
import { z } from "zod";

/** Schema version stamped on every realtime event payload. */
export const REALTIME_SCHEMA_VERSION = 1;

const idSchema = z.uuid();

// Fields shared by every realtime event. They are ephemeral, best-effort
// notifications — never a durable record — carrying enough IDs for a client to
// refetch the affected data. `workspaceId` is the isolation boundary.
const realtimeBase = {
  id: z.uuid(),
  schemaVersion: z.number(),
  createdAt: z.string(),
  workspaceId: idSchema,
  eventId: idSchema,
  attendeeId: idSchema,
  actorUserId: idSchema.optional(),
  correlationId: z.string().optional(),
};

/**
 * Realtime event contract. A discriminated union on `type`; today every variant
 * is attendee-centric and shares the same fields, but the union keeps each event
 * independently evolvable. Types mirror the recorded activity kinds
 * (`attendee.updated`, `checkin.performed`, `assigned_item.issued/revoked`).
 */
export const realtimeEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("attendee.updated"), ...realtimeBase }),
  z.object({ type: z.literal("attendee.checked_in"), ...realtimeBase }),
  z.object({ type: z.literal("attendee.item_issued"), ...realtimeBase }),
  z.object({ type: z.literal("attendee.item_revoked"), ...realtimeBase }),
]);

export type RealtimeEvent = z.infer<typeof realtimeEventSchema>;
export type RealtimeEventType = RealtimeEvent["type"];

/** Fields a caller supplies; the envelope fields (`id`, `schemaVersion`, `createdAt`) are filled in. */
export type RealtimeEventInput = Omit<
  RealtimeEvent,
  "id" | "schemaVersion" | "createdAt"
>;

/** Stamps the envelope fields onto a caller-supplied event input. */
export const buildRealtimeEvent = (input: RealtimeEventInput): RealtimeEvent =>
  ({
    ...input,
    id: randomUUID(),
    schemaVersion: REALTIME_SCHEMA_VERSION,
    createdAt: new Date().toISOString(),
  }) as RealtimeEvent;
