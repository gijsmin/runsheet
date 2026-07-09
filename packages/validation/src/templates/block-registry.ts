import type { DynamicBlockKind } from "./block-configs";
import type { TemplateType } from "./enums";
import {
  ALL_TYPES,
  BRIEFING_AND_ATTENDEE_EMAIL,
  NONE,
  PAGE_TYPES,
  SECTION_TYPES,
} from "./template-type-sets";

/**
 * `static` blocks render directly from stored structure; `container` blocks wrap
 * other blocks and govern whether they appear (e.g. `conditional_content`);
 * `dynamic_placeholder` blocks resolve data only at render time (the editor shows
 * a placeholder).
 */
export type BlockCapability = "static" | "container" | "dynamic_placeholder";

/** Render context a dynamic block needs when the renderer resolves it. */
export type BlockRenderContext = "attendee" | "guestlist";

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
  | "email_button";

/** Container blocks wrap other blocks (children render from stored structure).
 *  `section` is the editable unit (title + body + section-level visibility);
 *  `conditional_content` is the legacy visibility wrapper (retained, not
 *  inserted). */
export type ContainerBlockKind = "conditional_content" | "section";

export type BlockKind = StaticBlockKind | DynamicBlockKind | ContainerBlockKind;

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
  // Legacy standalone arbitrary link. Inline rich-text links are still
  // supported; this top-level card is no longer insertable or valid.
  { kind: "link_block", allowedTemplateTypes: NONE, capability: "static" },
  // Context-specific buttons.
  {
    kind: "email_button",
    allowedTemplateTypes: ["attendee_email"],
    capability: "static",
  },

  // Editable section unit (title + body + section-level visibility; order
  // pages have no visibility rules — the condition catalog has no order
  // sources).
  {
    kind: "section",
    allowedTemplateTypes: SECTION_TYPES,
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
    kind: "attendee_details",
    allowedTemplateTypes: ["briefing_page"],
    capability: "dynamic_placeholder",
    requiresContext: ["attendee"],
  },

  {
    kind: "conditional_content",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
    capability: "container",
    requiresContext: ["attendee", "guestlist"],
  },

  // Order-page functional blocks (spec 0032): typed placeholders the 0033
  // portal hydrates; the internal preview renders labeled stand-ins.
  {
    kind: "order_header",
    allowedTemplateTypes: ["order_page"],
    capability: "dynamic_placeholder",
  },
  {
    kind: "order_attendee_entry",
    allowedTemplateTypes: ["order_page"],
    capability: "dynamic_placeholder",
  },
  {
    kind: "order_attendee_overview",
    allowedTemplateTypes: ["order_page"],
    capability: "dynamic_placeholder",
  },
  {
    kind: "order_item_requests",
    allowedTemplateTypes: ["order_page"],
    capability: "dynamic_placeholder",
  },
  {
    kind: "order_submit",
    allowedTemplateTypes: ["order_page"],
    capability: "dynamic_placeholder",
  },
  {
    kind: "order_change_requests",
    allowedTemplateTypes: ["order_page"],
    capability: "dynamic_placeholder",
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
