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
  })
  .strict();
export type AttendeeDetailsField = z.infer<typeof attendeeDetailsFieldSchema>;

/** Default rows for a new attendee-details block. */
export const getDefaultAttendeeDetailsFields = (): AttendeeDetailsField[] => [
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
  {
    id: "custom-fields",
    label: "Custom fields",
    source: { type: "customFields", mode: "all" },
    visible: true,
  },
];

// Single-attendee description list. Rows render in configured order and pull
// from built-in variables or portable custom-field keys.
export const attendeeDetailsConfigSchema = z
  .object({
    // Optional author heading rendered above the list; empty ⇒ no heading (the
    // editor shows the block label as a placeholder).
    heading: z.string().trim().max(120).optional(),
    density: z.enum(attendeeDetailsDensityValues).default("comfortable"),
    // Block-level empty-value display.
    showWhenEmpty: z.boolean().optional(),
    fields: z
      .array(attendeeDetailsFieldSchema)
      .max(50)
      .default(() => getDefaultAttendeeDetailsFields()),
  })
  .strict();
export type AttendeeDetailsConfig = z.infer<typeof attendeeDetailsConfigSchema>;

const hexColorSchema = z
  .string()
  .trim()
  .regex(
    /^#(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/,
    "color must be a #RGB or #RRGGBB hex color",
  )
  .transform((value) => {
    const hex = value.slice(1);
    const full =
      hex.length === 3
        ? hex
            .split("")
            .map((part) => `${part}${part}`)
            .join("")
        : hex;
    return `#${full.toUpperCase()}`;
  });

export const eventHeaderModeValues = ["eventHeader", "banner"] as const;
export type EventHeaderMode = (typeof eventHeaderModeValues)[number];

export const eventHeaderObjectFitValues = ["cover", "contain"] as const;
export type EventHeaderObjectFit = (typeof eventHeaderObjectFitValues)[number];

export const eventHeaderImagePositionValues = [
  "center",
  "top",
  "bottom",
] as const;
export type EventHeaderImagePosition =
  (typeof eventHeaderImagePositionValues)[number];

export const EVENT_HEADER_DEFAULT_BACKGROUND = "#E7E4F5";
export const EVENT_HEADER_DEFAULT_TEXT = "#2F2947";

export const eventHeaderBannerImageSchema = z
  .object({
    fileId: z.uuid(),
    alt: z.string().trim().max(500).optional(),
    objectFit: z.enum(eventHeaderObjectFitValues).default("cover"),
    position: z.enum(eventHeaderImagePositionValues).default("center"),
  })
  .strict();
export type EventHeaderBannerImage = z.infer<
  typeof eventHeaderBannerImageSchema
>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const canonicalizeEventHeaderConfig = (value: unknown): unknown => {
  if (!isRecord(value)) return value;
  const next = { ...value };
  if (next.mode === "default" || next.mode === "styled") {
    next.mode = "eventHeader";
  }
  if (next.mode === undefined && isRecord(next.bannerImage)) {
    next.mode = "banner";
  }
  if (next.showLocation === undefined && typeof next.showVenue === "boolean") {
    next.showLocation = next.showVenue;
  }
  delete next.showVenue;
  return next;
};

// Briefing event header (system block) — event identity shown at the top of every
// briefing. Render-time data (event name/date/location); media references store
// `fileId` only, matching the template media model.
export const eventHeaderConfigSchema = z.preprocess(
  canonicalizeEventHeaderConfig,
  z
    .object({
      heading: z.string().trim().max(120).optional(),
      mode: z.enum(eventHeaderModeValues).default("eventHeader"),
      bannerImage: eventHeaderBannerImageSchema.nullable().optional(),
      backgroundColor: hexColorSchema.default(EVENT_HEADER_DEFAULT_BACKGROUND),
      textColor: hexColorSchema.default(EVENT_HEADER_DEFAULT_TEXT),
      showLocation: z.boolean().default(true),
      showDateRange: z.boolean().default(true),
    })
    .strict(),
);
export type EventHeaderConfig = z.infer<typeof eventHeaderConfigSchema>;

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
