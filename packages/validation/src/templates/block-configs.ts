import { z } from "zod";

/**
 * Config (`attrs`) schemas for the dynamic placeholder blocks. These blocks
 * resolve data only at render time (future spec); the editor stores the
 * author's configuration here and renders an editor-only placeholder.
 *
 * Every schema is `.strict()` and fully typed — no `z.any()`.
 */

export const attendeeTableConfigSchema = z
  .object({
    dataSource: z.enum(["guestlist_attendees"]).default("guestlist_attendees"),
    renderMode: z.enum(["row_per_attendee"]).default("row_per_attendee"),
    sortBy: z
      .enum(["name_asc", "name_desc", "created_asc"])
      .default("name_asc"),
    columns: z
      .array(z.enum(["name", "email", "company", "status"]))
      .min(1)
      .default(["name", "email", "status"]),
    emptyBehavior: z.enum(["hide", "show_message"]).default("hide"),
  })
  .strict();

export const credentialSummaryConfigSchema = z
  .object({
    variant: z.enum(["compact", "detailed"]).default("compact"),
    showCollectionPoint: z.boolean().default(true),
  })
  .strict();

export const assignedItemsConfigSchema = z
  .object({
    groupBy: z.enum(["none", "category", "date"]).default("none"),
    showStatus: z.boolean().default(true),
  })
  .strict();

export const confirmationDetailsConfigSchema = z
  .object({
    showEventDetails: z.boolean().default(true),
    showGuestlist: z.boolean().default(true),
  })
  .strict();

export const orderSummaryConfigSchema = z
  .object({
    showLineItems: z.boolean().default(true),
    showTotals: z.boolean().default(true),
  })
  .strict();

export const orderItemsTableConfigSchema = z
  .object({
    columns: z
      .array(z.enum(["item", "quantity", "unit_price", "subtotal"]))
      .min(1)
      .default(["item", "quantity", "subtotal"]),
  })
  .strict();

export const orderDeadlineConfigSchema = z
  .object({
    emphasis: z.enum(["default", "urgent"]).default("default"),
  })
  .strict();

export const partnerInstructionsConfigSchema = z
  .object({
    showContact: z.boolean().default(true),
  })
  .strict();

export const deadlineNoticeConfigSchema = z
  .object({
    tone: z.enum(["info", "warning"]).default("info"),
  })
  .strict();

// Row spacing of the rendered attendee-details description list (ordered
// least→most spacing, which is also the editor's segmented-control order).
export const attendeeDetailsDensityValues = ["compact", "comfortable"] as const;
export type AttendeeDetailsDensity =
  (typeof attendeeDetailsDensityValues)[number];

// Single-attendee description list (spec 0037). A dedicated kind — semantically
// distinct from the multi-attendee `attendee_table`. The field set is fixed
// (standard attendee fields + guestlist + custom-field values); `showCustomFields`
// is the only data toggle. The author may set an optional `heading` rendered
// above the list and pick the row `density` (presentation only — the values stay
// system-filled).
export const attendeeDetailsConfigSchema = z
  .object({
    showCustomFields: z.boolean().default(true),
    // Optional author heading rendered above the list; empty ⇒ no heading (the
    // editor shows the block label as a placeholder).
    heading: z.string().trim().max(120).optional(),
    density: z.enum(attendeeDetailsDensityValues).default("comfortable"),
  })
  .strict();
export type AttendeeDetailsConfig = z.infer<typeof attendeeDetailsConfigSchema>;

// Briefing event header (system block) — event identity shown at the top of every
// briefing. Render-time data (event name/date/venue); the editor shows a placeholder.
// `showVenue` is the only display toggle.
export const eventHeaderConfigSchema = z
  .object({
    showVenue: z.boolean().default(true),
  })
  .strict();

/** Kinds of blocks whose data resolves only at render time. */
export const dynamicBlockKinds = [
  "event_header",
  "attendee_table",
  "attendee_details",
  "credential_summary",
  "assigned_items",
  "confirmation_details",
  "order_summary",
  "order_items_table",
  "order_deadline",
  "partner_instructions",
  "deadline_notice",
] as const;
export type DynamicBlockKind = (typeof dynamicBlockKinds)[number];

/** Per-kind config schema for the dynamic placeholder blocks. */
export const DYNAMIC_BLOCK_CONFIG_SCHEMAS = {
  event_header: eventHeaderConfigSchema,
  attendee_table: attendeeTableConfigSchema,
  attendee_details: attendeeDetailsConfigSchema,
  credential_summary: credentialSummaryConfigSchema,
  assigned_items: assignedItemsConfigSchema,
  confirmation_details: confirmationDetailsConfigSchema,
  order_summary: orderSummaryConfigSchema,
  order_items_table: orderItemsTableConfigSchema,
  order_deadline: orderDeadlineConfigSchema,
  partner_instructions: partnerInstructionsConfigSchema,
  deadline_notice: deadlineNoticeConfigSchema,
} as const satisfies Record<DynamicBlockKind, z.ZodTypeAny>;
