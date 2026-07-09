import {
  attendeeDetailsConfigSchema,
  eventHeaderConfigSchema,
  type OrderPageBlockKind,
  orderPageBlockKinds,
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
  // The six required functional blocks plus one editable section (spec 0032):
  // a default order page satisfies required-block validation out of the box.
  order_page: [
    "order_header",
    "order_attendee_entry",
    "order_attendee_overview",
    "order_item_requests",
    "section",
    "order_change_requests",
    "order_submit",
  ],
  // Stored legacy order emails are not creatable, but keep a minimal parseable
  // starter for direct callers.
  order_email: ["paragraph"],
};

const isOrderPageBlockKind = (kind: BlockKind): kind is OrderPageBlockKind =>
  (orderPageBlockKinds as readonly string[]).includes(kind);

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
        // Centered by default (matches v3); explicit so the card, the settings
        // panel, and the email renderer all agree on alignment.
        attrs: {
          label: "Confirm attendance",
          style: "primary",
          alignment: "center",
        },
      };
    default:
      if (isOrderPageBlockKind(kind)) {
        return { type: kind, attrs: {} };
      }
      // The default lists above only use the handled kinds; fall back to an
      // empty paragraph rather than emit an invalid node.
      return { type: "paragraph" };
  }
};

/**
 * Titles applied, in order, to a type's default `section` blocks. The attendee
 * email opens with a titled Intro and Footer & instructions (persisted document
 * content, hardcoded like the confirmation-button label — not i18n). Sections
 * without a title here stay untitled starters.
 */
const DEFAULT_SECTION_TITLES: Partial<Record<TemplateType, readonly string[]>> =
  {
    attendee_email: ["Intro", "Footer & instructions"],
  };

/** A starter `TemplateDocument` for a new template of the given type. */
export const createDefaultDocument = (
  templateType: TemplateType,
): TemplateDocument => {
  const titles = DEFAULT_SECTION_TITLES[templateType] ?? [];
  let sectionIndex = 0;
  return {
    type: "doc",
    version: TEMPLATE_DOCUMENT_VERSION,
    content: DEFAULT_BLOCK_KINDS_BY_TYPE[templateType].map((kind) => {
      const node = buildDefaultNode(kind);
      if (node.type !== "section") return node;
      const title = titles[sectionIndex++];
      // The title labels the section card (and is editable); it isn't shown on
      // the rendered page by default (showTitle stays false).
      return title ? { ...node, attrs: { ...node.attrs, title } } : node;
    }),
  };
};
