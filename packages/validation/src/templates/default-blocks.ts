import {
  attendeeDetailsConfigSchema,
  eventHeaderConfigSchema,
} from "./block-configs";
import type { BlockKind } from "./block-registry";
import {
  type BlockNode,
  TEMPLATE_DOCUMENT_VERSION,
  type TemplateDocument,
} from "./document";
import type { TemplateType } from "./enums";

/**
 * Starter blocks for a new template of each type. Used by create flows
 * (Phase 2) — defined here in the validation domain only. Each list includes the
 * type's enforced required blocks, so a default document satisfies required-block
 * validation out of the box.
 */
export const DEFAULT_BLOCK_KINDS_BY_TYPE: Record<
  TemplateType,
  readonly BlockKind[]
> = {
  briefing_page: ["event_header", "attendee_details", "section"],
  attendee_email: ["section", "email_button", "section"],
  // Order types are deferred (no section/worksheet blocks yet); keep a minimal
  // flat starter.
  order_page: ["heading", "paragraph"],
  order_email: ["paragraph", "order_button"],
};

/** Builds a minimal, schema-valid node for a default block kind. */
const buildDefaultNode = (kind: BlockKind): BlockNode => {
  switch (kind) {
    case "heading":
      return { type: "heading", attrs: { level: 2 }, content: [] };
    case "paragraph":
      return { type: "paragraph" };
    case "section":
      return {
        type: "section",
        attrs: { showTitle: false },
        content: [{ type: "paragraph" }],
      };
    case "event_header":
      return {
        type: "event_header",
        attrs: eventHeaderConfigSchema.parse({}),
      };
    case "attendee_details":
      return {
        type: "attendee_details",
        attrs: attendeeDetailsConfigSchema.parse({}),
      };
    case "email_button":
      return {
        type: "email_button",
        attrs: { label: "Confirm attendance", style: "primary" },
      };
    case "order_button":
      return {
        type: "order_button",
        attrs: { label: "Open order worksheet", style: "primary" },
      };
    default:
      // The default lists above only use the handled kinds; fall back to an
      // empty paragraph rather than emit an invalid node.
      return { type: "paragraph" };
  }
};

/** A starter `TemplateDocument` for a new template of the given type. */
export const createDefaultDocument = (
  templateType: TemplateType,
): TemplateDocument => ({
  type: "doc",
  version: TEMPLATE_DOCUMENT_VERSION,
  content: DEFAULT_BLOCK_KINDS_BY_TYPE[templateType].map(buildDefaultNode),
});
