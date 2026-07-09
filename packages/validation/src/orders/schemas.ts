import { z } from "zod";

// Mirrors @runsheet/database enums (this package depends only on zod). Input
// schemas accept the UPPERCASE GraphQL enum names and transform to the stored
// lowercase values (items-module convention).
export const orderApprovalModeValues = [
  "auto_approval",
  "manual_review",
] as const;
export type OrderApprovalMode = (typeof orderApprovalModeValues)[number];
export const orderApprovalModeInputSchema = z
  .enum(["AUTO_APPROVAL", "MANUAL_REVIEW"])
  .transform(
    (value): OrderApprovalMode => value.toLowerCase() as OrderApprovalMode,
  );

export const itemRequestScopeValues = ["attendee", "order"] as const;
export type ItemRequestScope = (typeof itemRequestScopeValues)[number];
export const itemRequestScopeInputSchema = z
  .enum(["ATTENDEE", "ORDER"])
  .transform(
    (value): ItemRequestScope => value.toLowerCase() as ItemRequestScope,
  );

const trimmedNullableString = (maxLength: number) =>
  z
    .string()
    .trim()
    .transform((value) => (value.length === 0 ? null : value))
    .pipe(z.string().max(maxLength).nullable())
    .nullable();

/** Organizer instructions rendered in the portal header block and emails. */
export const orderInstructionsSchema = trimmedNullableString(5000);

/** Latest partner-visible change-request message (required, capped). */
export const orderChangesRequestedMessageSchema = z
  .string()
  .trim()
  .min(1)
  .max(2000);

/** Current row-level reviewer note (spec 0032 D6); blank clears to null. */
export const orderReviewNoteSchema = trimmedNullableString(500);

export const orderMaxAttendeesSchema = z.number().int().positive().nullable();

export const orderDeadlineSchema = z
  .union([z.string(), z.number(), z.date()])
  .pipe(z.coerce.date())
  .nullable();

export const createOrderInputSchema = z
  .object({
    partnerId: z.uuid(),
    approvalMode: orderApprovalModeInputSchema.optional(),
    deadlineAt: orderDeadlineSchema.optional(),
    maxAttendees: orderMaxAttendeesSchema.optional(),
    allowEditsAfterSubmit: z.boolean().optional(),
    instructions: orderInstructionsSchema.optional(),
  })
  .strict();

export type CreateOrderInput = z.infer<typeof createOrderInputSchema>;

export const orderItemAllocationInputSchema = z
  .object({
    itemId: z.uuid(),
    eventDateId: z.uuid().nullable().optional(),
    scope: itemRequestScopeInputSchema,
    limit: z.number().int().min(0),
  })
  .strict();

export type OrderItemAllocationInput = z.infer<
  typeof orderItemAllocationInputSchema
>;

const UPDATE_ORDER_FIELD_KEYS = [
  "approvalMode",
  "deadlineAt",
  "maxAttendees",
  "allowEditsAfterSubmit",
  "instructions",
  "portalTemplateId",
  "guestlistIds",
  "allocations",
  "partnerContactIds",
] as const;

/**
 * Patch-style configuration update: each present field replaces the stored
 * value; the three collections carry the full desired set and are diffed
 * server-side. Lifecycle fields are not editable here (spec 0032).
 */
export const updateOrderInputSchema = z
  .object({
    approvalMode: orderApprovalModeInputSchema.optional(),
    deadlineAt: orderDeadlineSchema.optional(),
    maxAttendees: orderMaxAttendeesSchema.optional(),
    allowEditsAfterSubmit: z.boolean().optional(),
    instructions: orderInstructionsSchema.optional(),
    portalTemplateId: z.uuid().nullable().optional(),
    guestlistIds: z.array(z.uuid()).max(100).optional(),
    allocations: z.array(orderItemAllocationInputSchema).max(250).optional(),
    partnerContactIds: z.array(z.uuid()).max(100).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (!UPDATE_ORDER_FIELD_KEYS.some((key) => value[key] !== undefined)) {
      ctx.addIssue({
        code: "custom",
        message: "At least one field must be provided",
      });
    }
    if (value.guestlistIds) {
      if (new Set(value.guestlistIds).size !== value.guestlistIds.length) {
        ctx.addIssue({
          code: "custom",
          path: ["guestlistIds"],
          message: "Duplicate guestlist",
        });
      }
    }
    if (value.partnerContactIds) {
      if (
        new Set(value.partnerContactIds).size !== value.partnerContactIds.length
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["partnerContactIds"],
          message: "Duplicate contact",
        });
      }
    }
    if (value.allocations) {
      const slots = new Set<string>();
      for (const [index, allocation] of value.allocations.entries()) {
        const slot = `${allocation.itemId}:${allocation.eventDateId ?? ""}:${allocation.scope}`;
        if (slots.has(slot)) {
          ctx.addIssue({
            code: "custom",
            path: ["allocations", index],
            message: "Duplicate allocation slot",
          });
        }
        slots.add(slot);
      }
    }
  });

export type UpdateOrderInput = z.infer<typeof updateOrderInputSchema>;

const requestChangesRowSchema = z
  .object({
    id: z.uuid(),
    reviewNote: orderReviewNoteSchema.optional(),
  })
  .strict();

/**
 * Request-changes input (spec 0032): the partner-visible message plus optional
 * per-row declines (attendee rows / item-request rows) that carry a current
 * reviewer note.
 */
export const requestOrderChangesInputSchema = z
  .object({
    message: orderChangesRequestedMessageSchema,
    declineAttendeeRows: z.array(requestChangesRowSchema).max(500).optional(),
    declineItemRows: z.array(requestChangesRowSchema).max(500).optional(),
  })
  .strict();

export type RequestOrderChangesInput = z.infer<
  typeof requestOrderChangesInputSchema
>;

/**
 * Cross-catalog compatibility rule (spec 0032 §Data Model): which allocation /
 * request scope an item's `assignment_scope` admits. A null stored scope reads
 * as the `attendees` default (the items module's convention); `operational`
 * items are never order-allocatable.
 */
export const isAllocationScopeCompatible = (
  requestScope: ItemRequestScope,
  itemAssignmentScope:
    | "attendees"
    | "orders"
    | "attendees_and_orders"
    | "operational"
    | null,
): boolean => {
  const stored = itemAssignmentScope ?? "attendees";
  if (requestScope === "attendee") {
    return stored === "attendees" || stored === "attendees_and_orders";
  }
  return stored === "orders" || stored === "attendees_and_orders";
};
