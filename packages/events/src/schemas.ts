import { idSchema, z } from "@runsheet/validation";
import { DomainEventKind } from "./constants";

// Bare payload shapes; wrapped .strict() (producer) and .passthrough()
// (persisted) below — see the persisted-schema note for the rolling-deploy why.
const domainEventPayloadShapeByKind = {
  [DomainEventKind.SystemTest]: {
    message: z.string().min(1),
  },
  [DomainEventKind.EventUpdated]: {
    eventId: idSchema,
  },
  [DomainEventKind.AttendeeUpdated]: {
    eventId: idSchema,
    attendeeId: idSchema,
  },
  [DomainEventKind.CheckinUpdated]: {
    eventId: idSchema,
    attendeeId: idSchema.optional(),
  },
  [DomainEventKind.ReportReady]: {
    reportId: idSchema,
  },
  [DomainEventKind.WorkspaceActivityCreated]: {
    activityId: idSchema,
  },
} as const;

const strictPayloadSchema = <Shape extends Record<string, z.ZodType>>(
  shape: Shape,
) => z.object(shape).strict();

const persistedPayloadSchema = <Shape extends Record<string, z.ZodType>>(
  shape: Shape,
) => z.object(shape).passthrough();

export const domainEventPayloadSchemaByKind = {
  [DomainEventKind.SystemTest]: strictPayloadSchema(
    domainEventPayloadShapeByKind[DomainEventKind.SystemTest],
  ),
  [DomainEventKind.EventUpdated]: strictPayloadSchema(
    domainEventPayloadShapeByKind[DomainEventKind.EventUpdated],
  ),
  [DomainEventKind.AttendeeUpdated]: strictPayloadSchema(
    domainEventPayloadShapeByKind[DomainEventKind.AttendeeUpdated],
  ),
  [DomainEventKind.CheckinUpdated]: strictPayloadSchema(
    domainEventPayloadShapeByKind[DomainEventKind.CheckinUpdated],
  ),
  [DomainEventKind.ReportReady]: strictPayloadSchema(
    domainEventPayloadShapeByKind[DomainEventKind.ReportReady],
  ),
  [DomainEventKind.WorkspaceActivityCreated]: strictPayloadSchema(
    domainEventPayloadShapeByKind[DomainEventKind.WorkspaceActivityCreated],
  ),
} as const;

// Passthrough variants for parsing persisted rows: extra fields are preserved
// rather than rejected, so a producer that adds a new payload key doesn't
// poison the relay during a rolling deploy.
const persistedPayloadSchemaByKind = {
  [DomainEventKind.SystemTest]: persistedPayloadSchema(
    domainEventPayloadShapeByKind[DomainEventKind.SystemTest],
  ),
  [DomainEventKind.EventUpdated]: persistedPayloadSchema(
    domainEventPayloadShapeByKind[DomainEventKind.EventUpdated],
  ),
  [DomainEventKind.AttendeeUpdated]: persistedPayloadSchema(
    domainEventPayloadShapeByKind[DomainEventKind.AttendeeUpdated],
  ),
  [DomainEventKind.CheckinUpdated]: persistedPayloadSchema(
    domainEventPayloadShapeByKind[DomainEventKind.CheckinUpdated],
  ),
  [DomainEventKind.ReportReady]: persistedPayloadSchema(
    domainEventPayloadShapeByKind[DomainEventKind.ReportReady],
  ),
  [DomainEventKind.WorkspaceActivityCreated]: persistedPayloadSchema(
    domainEventPayloadShapeByKind[DomainEventKind.WorkspaceActivityCreated],
  ),
} as const;

const domainEventBaseSchema = {
  workspaceId: idSchema,
  occurredAt: z.date().optional(),
};

export const systemTestDomainEventInputSchema = z
  .object({
    ...domainEventBaseSchema,
    kind: z.literal(DomainEventKind.SystemTest),
    payload: domainEventPayloadSchemaByKind[DomainEventKind.SystemTest],
  })
  .strict();

export const eventUpdatedDomainEventInputSchema = z
  .object({
    ...domainEventBaseSchema,
    kind: z.literal(DomainEventKind.EventUpdated),
    payload: domainEventPayloadSchemaByKind[DomainEventKind.EventUpdated],
  })
  .strict();

export const attendeeUpdatedDomainEventInputSchema = z
  .object({
    ...domainEventBaseSchema,
    kind: z.literal(DomainEventKind.AttendeeUpdated),
    payload: domainEventPayloadSchemaByKind[DomainEventKind.AttendeeUpdated],
  })
  .strict();

export const checkinUpdatedDomainEventInputSchema = z
  .object({
    ...domainEventBaseSchema,
    kind: z.literal(DomainEventKind.CheckinUpdated),
    payload: domainEventPayloadSchemaByKind[DomainEventKind.CheckinUpdated],
  })
  .strict();

export const reportReadyDomainEventInputSchema = z
  .object({
    ...domainEventBaseSchema,
    kind: z.literal(DomainEventKind.ReportReady),
    payload: domainEventPayloadSchemaByKind[DomainEventKind.ReportReady],
  })
  .strict();

export const workspaceActivityCreatedDomainEventInputSchema = z
  .object({
    ...domainEventBaseSchema,
    kind: z.literal(DomainEventKind.WorkspaceActivityCreated),
    payload:
      domainEventPayloadSchemaByKind[DomainEventKind.WorkspaceActivityCreated],
  })
  .strict();

export const domainEventInputSchema = z.discriminatedUnion("kind", [
  systemTestDomainEventInputSchema,
  eventUpdatedDomainEventInputSchema,
  attendeeUpdatedDomainEventInputSchema,
  checkinUpdatedDomainEventInputSchema,
  reportReadyDomainEventInputSchema,
  workspaceActivityCreatedDomainEventInputSchema,
]);

const persistedDomainEventBaseSchema = {
  id: idSchema,
  workspaceId: idSchema,
  occurredAt: z.date(),
  publishedAt: z.date().nullable(),
  attempts: z.number().int().nonnegative(),
  lastError: z.string().nullable(),
};

// Persisted (read-side) schemas accept unknown keys (top-level and inside
// `payload`) so a producer that adds fields can roll out before the worker
// without poisoning the relay; producers still parse via `.strict()` input
// schemas (see the passthrough-variants note above).
export const persistedDomainEventSchema = z.discriminatedUnion("kind", [
  z
    .object({
      ...persistedDomainEventBaseSchema,
      kind: z.literal(DomainEventKind.SystemTest),
      payload: persistedPayloadSchemaByKind[DomainEventKind.SystemTest],
    })
    .passthrough(),
  z
    .object({
      ...persistedDomainEventBaseSchema,
      kind: z.literal(DomainEventKind.EventUpdated),
      payload: persistedPayloadSchemaByKind[DomainEventKind.EventUpdated],
    })
    .passthrough(),
  z
    .object({
      ...persistedDomainEventBaseSchema,
      kind: z.literal(DomainEventKind.AttendeeUpdated),
      payload: persistedPayloadSchemaByKind[DomainEventKind.AttendeeUpdated],
    })
    .passthrough(),
  z
    .object({
      ...persistedDomainEventBaseSchema,
      kind: z.literal(DomainEventKind.CheckinUpdated),
      payload: persistedPayloadSchemaByKind[DomainEventKind.CheckinUpdated],
    })
    .passthrough(),
  z
    .object({
      ...persistedDomainEventBaseSchema,
      kind: z.literal(DomainEventKind.ReportReady),
      payload: persistedPayloadSchemaByKind[DomainEventKind.ReportReady],
    })
    .passthrough(),
  z
    .object({
      ...persistedDomainEventBaseSchema,
      kind: z.literal(DomainEventKind.WorkspaceActivityCreated),
      payload:
        persistedPayloadSchemaByKind[DomainEventKind.WorkspaceActivityCreated],
    })
    .passthrough(),
]);

export const parseDomainEventInput = (input: unknown) =>
  domainEventInputSchema.parse(input);

export const parsePersistedDomainEvent = (input: unknown) =>
  persistedDomainEventSchema.parse(input);

/**
 * Returns the names of payload fields known to the producer-side schema for a
 * given kind. The relay compares this against the persisted row's payload to
 * surface forward-compatible extras at debug level.
 */
export const getKnownPayloadKeys = (
  kind: keyof typeof domainEventPayloadShapeByKind,
): readonly string[] => Object.keys(domainEventPayloadShapeByKind[kind]);
