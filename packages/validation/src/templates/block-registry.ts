import type { DynamicBlockKind } from "./block-configs";
import type { TemplateType } from "./enums";
import {
  ALL_TYPES,
  BRIEFING_AND_ATTENDEE_EMAIL,
  NONE,
  ORDER_TYPES,
  PAGE_TYPES,
} from "./template-type-sets";

/**
 * `static` blocks render directly from stored structure; `container` blocks wrap
 * other blocks and govern whether they appear (e.g. `conditional_content`);
 * `dynamic_placeholder` blocks resolve data only at render time (the editor shows
 * a placeholder); `future` blocks are reserved and never insertable/valid in v1.
 */
export type BlockCapability =
  | "static"
  | "container"
  | "dynamic_placeholder"
  | "future";

/** Render context a dynamic block needs when the future renderer resolves it. */
export type BlockRenderContext = "attendee" | "guestlist" | "order" | "partner";

export type StaticBlockKind =
  | "paragraph"
  | "heading"
  | "bulletList"
  | "orderedList"
  | "listItem"
  | "callout"
  | "button"
  | "divider"
  | "image"
  | "file_download"
  | "map_link"
  | "link_block"
  | "email_button"
  | "order_button";

export type FutureBlockKind = "qr_code" | "payment_summary" | "calendar_invite";

/** Container blocks wrap other blocks (children render from stored structure).
 *  `section` is the editable unit (title + body + section-level visibility);
 *  `conditional_content` is the legacy visibility wrapper (retained, not
 *  inserted). */
export type ContainerBlockKind = "conditional_content" | "section";

export type BlockKind =
  | StaticBlockKind
  | DynamicBlockKind
  | ContainerBlockKind
  | FutureBlockKind;

export type BlockDescriptor = {
  kind: BlockKind;
  allowedTemplateTypes: readonly TemplateType[];
  capability: BlockCapability;
  requiresContext?: readonly BlockRenderContext[];
};

/**
 * Single source of truth for which blocks each template type allows. Email
 * types only receive email-safe blocks (no `map_link` / layout-heavy blocks).
 * The dashboard insert menu layers labels/icons/descriptions on top.
 */
export const TEMPLATE_BLOCK_REGISTRY: readonly BlockDescriptor[] = [
  // Formatting primitives — every type.
  { kind: "paragraph", allowedTemplateTypes: ALL_TYPES, capability: "static" },
  { kind: "heading", allowedTemplateTypes: ALL_TYPES, capability: "static" },
  { kind: "bulletList", allowedTemplateTypes: ALL_TYPES, capability: "static" },
  {
    kind: "orderedList",
    allowedTemplateTypes: ALL_TYPES,
    capability: "static",
  },
  { kind: "listItem", allowedTemplateTypes: ALL_TYPES, capability: "static" },
  { kind: "callout", allowedTemplateTypes: ALL_TYPES, capability: "static" },
  { kind: "button", allowedTemplateTypes: ALL_TYPES, capability: "static" },
  { kind: "divider", allowedTemplateTypes: ALL_TYPES, capability: "static" },
  { kind: "image", allowedTemplateTypes: ALL_TYPES, capability: "static" },
  {
    kind: "file_download",
    allowedTemplateTypes: ALL_TYPES,
    capability: "static",
  },
  // map_link is page-only (not email-safe).
  { kind: "map_link", allowedTemplateTypes: PAGE_TYPES, capability: "static" },
  // Standalone arbitrary link (the freeform counterpart to the preset button) —
  // email-safe, all types.
  { kind: "link_block", allowedTemplateTypes: ALL_TYPES, capability: "static" },
  // Context-specific buttons.
  {
    kind: "email_button",
    allowedTemplateTypes: ["attendee_email"],
    capability: "static",
  },
  {
    kind: "order_button",
    allowedTemplateTypes: ["order_email"],
    capability: "static",
  },

  // Editable section unit (title + body + section-level visibility).
  {
    kind: "section",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
    capability: "container",
    requiresContext: ["attendee", "guestlist"],
  },

  // Briefing-page system / dynamic blocks.
  {
    kind: "event_header",
    allowedTemplateTypes: ["briefing_page"],
    capability: "dynamic_placeholder",
    requiresContext: ["attendee"],
  },
  {
    kind: "attendee_table",
    allowedTemplateTypes: ["briefing_page"],
    capability: "dynamic_placeholder",
    requiresContext: ["guestlist", "attendee"],
  },
  {
    kind: "attendee_details",
    allowedTemplateTypes: ["briefing_page"],
    capability: "dynamic_placeholder",
    requiresContext: ["attendee"],
  },
  {
    kind: "credential_summary",
    allowedTemplateTypes: ["briefing_page", "attendee_email"],
    capability: "dynamic_placeholder",
    requiresContext: ["attendee"],
  },
  {
    kind: "assigned_items",
    allowedTemplateTypes: ["briefing_page", "attendee_email"],
    capability: "dynamic_placeholder",
    requiresContext: ["attendee"],
  },

  // Attendee-email dynamic blocks.
  {
    kind: "confirmation_details",
    allowedTemplateTypes: ["attendee_email"],
    capability: "dynamic_placeholder",
    requiresContext: ["attendee"],
  },

  // Order surfaces (forward seam — orders not shipped).
  {
    kind: "order_summary",
    allowedTemplateTypes: ORDER_TYPES,
    capability: "dynamic_placeholder",
    requiresContext: ["order"],
  },
  {
    kind: "order_items_table",
    allowedTemplateTypes: ORDER_TYPES,
    capability: "dynamic_placeholder",
    requiresContext: ["order"],
  },
  {
    kind: "order_deadline",
    allowedTemplateTypes: ["order_page"],
    capability: "dynamic_placeholder",
    requiresContext: ["order"],
  },
  {
    kind: "partner_instructions",
    allowedTemplateTypes: ["order_page"],
    capability: "dynamic_placeholder",
    requiresContext: ["partner"],
  },
  {
    kind: "deadline_notice",
    allowedTemplateTypes: ["order_email"],
    capability: "dynamic_placeholder",
    requiresContext: ["order"],
  },

  // Future / disabled — present only as explicitly unavailable entries.
  { kind: "qr_code", allowedTemplateTypes: NONE, capability: "future" },
  { kind: "payment_summary", allowedTemplateTypes: NONE, capability: "future" },
  { kind: "calendar_invite", allowedTemplateTypes: NONE, capability: "future" },
  {
    kind: "conditional_content",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
    capability: "container",
    requiresContext: ["attendee", "guestlist"],
  },
];

const BLOCK_BY_KIND: ReadonlyMap<string, BlockDescriptor> = new Map(
  TEMPLATE_BLOCK_REGISTRY.map((entry) => [entry.kind, entry]),
);

/** Lists the blocks permitted for a template type (excludes `future`). */
export const listBlocksForType = (
  templateType: TemplateType,
): BlockDescriptor[] =>
  TEMPLATE_BLOCK_REGISTRY.filter((entry) =>
    entry.allowedTemplateTypes.includes(templateType),
  );

/** True when a block kind may appear in a document of the given type. */
export const isBlockAllowedForType = (
  kind: string,
  templateType: TemplateType,
): boolean => {
  const descriptor = BLOCK_BY_KIND.get(kind);
  return descriptor
    ? descriptor.allowedTemplateTypes.includes(templateType)
    : false;
};

/** Looks up a block descriptor by kind. */
export const getBlockDescriptor = (kind: string): BlockDescriptor | undefined =>
  BLOCK_BY_KIND.get(kind);
