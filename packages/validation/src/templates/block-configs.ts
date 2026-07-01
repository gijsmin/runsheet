import { z } from "zod";

/**
 * Config (`attrs`) schemas for the dynamic placeholder blocks. These blocks
 * resolve data only at render time (future spec); the editor stores the
 * author's configuration here and renders an editor-only placeholder.
 *
 * Every schema is `.strict()` and fully typed — no `z.any()`.
 */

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

// A configurable attendee-details row pulls its value from one of three sources:
// a built-in briefing variable (`{scope,key}` — the same ref shape the variable
// catalog uses), a single portable custom field (referenced by its stable
// per-guestlist `key`, never a guestlist-specific id, so the template stays
// reusable across guestlists), or the whole custom-field group (`"all"`, which
// expands to every guestlist custom field at render). Values resolve at render
// time and fail soft to "" when unavailable.
export const attendeeDetailsFieldSourceSchema = z.discriminatedUnion("type", [
  z
    .object({ type: z.literal("variable"), scope: z.string(), key: z.string() })
    .strict(),
  z
    .object({
      type: z.literal("customField"),
      key: z.string(),
      labelFallback: z.string().optional(),
    })
    .strict(),
  z
    .object({ type: z.literal("customFields"), mode: z.literal("all") })
    .strict(),
]);
export type AttendeeDetailsFieldSource = z.infer<
  typeof attendeeDetailsFieldSourceSchema
>;

export const attendeeDetailsFieldSchema = z
  .object({
    id: z.string().min(1),
    label: z.string().trim().max(120),
    source: attendeeDetailsFieldSourceSchema,
    visible: z.boolean().default(true),
    // Default false: a visible row whose value resolves empty is skipped unless
    // this is true (keeps configured-but-missing custom fields from leaving ugly
    // blank rows by default).
    showWhenEmpty: z.boolean().optional(),
  })
  .strict();
export type AttendeeDetailsField = z.infer<typeof attendeeDetailsFieldSchema>;

// Single-attendee description list (spec 0037). Legacy blocks carry no `fields`
// and render a fixed set (attendee/guestlist/custom-field values) gated by
// `showCustomFields`. When `fields` is present it is authoritative: rows render
// in order and `showCustomFields` no longer auto-appends. The author may set an
// optional `heading` rendered above the list and pick the row `density`.
export const attendeeDetailsConfigSchema = z
  .object({
    // Legacy data toggle — only drives the no-`fields` render path.
    showCustomFields: z.boolean().default(true),
    // Optional author heading rendered above the list; empty ⇒ no heading (the
    // editor shows the block label as a placeholder).
    heading: z.string().trim().max(120).optional(),
    density: z.enum(attendeeDetailsDensityValues).default("comfortable"),
    // Author-configured rows. Absent ⇒ legacy default render.
    fields: z.array(attendeeDetailsFieldSchema).max(50).optional(),
  })
  .strict();
export type AttendeeDetailsConfig = z.infer<typeof attendeeDetailsConfigSchema>;

/**
 * The editor's display seed for a block with no configured `fields`: the three
 * built-in rows, plus the whole-custom-field group when the legacy
 * `showCustomFields` toggle is on. Display-only — NOT persisted until the author
 * actually edits field configuration; the resolver keeps its own legacy path so
 * an unedited block renders exactly as before.
 */
export const getDefaultAttendeeDetailsFields = (
  showCustomFields = true,
): AttendeeDetailsField[] => {
  const fields: AttendeeDetailsField[] = [
    {
      id: "attendee",
      label: "Attendee",
      source: { type: "variable", scope: "attendee", key: "fullName" },
      visible: true,
    },
    {
      id: "partner",
      label: "Partner",
      source: { type: "variable", scope: "guestlist", key: "name" },
      visible: true,
    },
    {
      id: "email",
      label: "Email",
      source: { type: "variable", scope: "attendee", key: "email" },
      visible: true,
    },
  ];
  if (showCustomFields) {
    fields.push({
      id: "custom-fields",
      label: "Custom fields",
      source: { type: "customFields", mode: "all" },
      visible: true,
    });
  }
  return fields;
};

/** Returns `config` with a display `fields` list (seeded when unset). */
export const normalizeAttendeeDetailsBlockConfig = (
  config: AttendeeDetailsConfig,
): AttendeeDetailsConfig & { fields: AttendeeDetailsField[] } => ({
  ...config,
  fields:
    config.fields ?? getDefaultAttendeeDetailsFields(config.showCustomFields),
});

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
  "attendee_details",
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
  attendee_details: attendeeDetailsConfigSchema,
  order_summary: orderSummaryConfigSchema,
  order_items_table: orderItemsTableConfigSchema,
  order_deadline: orderDeadlineConfigSchema,
  partner_instructions: partnerInstructionsConfigSchema,
  deadline_notice: deadlineNoticeConfigSchema,
} as const satisfies Record<DynamicBlockKind, z.ZodTypeAny>;
