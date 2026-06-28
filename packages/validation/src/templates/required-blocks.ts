import type { BlockKind } from "./block-registry";
import type { TemplateType } from "./enums";

/**
 * A required block per template type.
 *
 * - `enforced` requirements name an existing block kind and are validated at
 *   document time (`validateAgainstTemplateDefinition`).
 * - `forward_seam` requirements name a worksheet/system block whose kind does
 *   not exist yet (depends on a consuming spec, e.g. Orders 0032/0033). They are
 *   documented here but NOT enforced, so authors are never blocked on a kind
 *   they cannot insert.
 */
export type RequiredBlock =
  | { status: "enforced"; kind: BlockKind; label: string }
  | { status: "forward_seam"; seam: string; label: string; note?: string };

export const REQUIRED_BLOCKS_BY_TYPE: Record<
  TemplateType,
  readonly RequiredBlock[]
> = {
  briefing_page: [
    {
      status: "enforced",
      kind: "attendee_details",
      label: "General information",
    },
    {
      status: "forward_seam",
      seam: "event_header",
      label: "Event header",
      note: "No dedicated event-header block kind yet; today represented by an author-added heading/image.",
    },
  ],
  attendee_email: [
    {
      status: "enforced",
      kind: "email_button",
      label: "Attendee action block",
    },
  ],
  order_page: [
    {
      status: "forward_seam",
      seam: "partner_order_header",
      label: "Partner order header",
      note: "Worksheet system block; depends on Orders (0032/0033).",
    },
    {
      status: "forward_seam",
      seam: "attendee_management",
      label: "Attendee management",
      note: "Worksheet system block; depends on Orders (0032/0033).",
    },
    {
      status: "forward_seam",
      seam: "item_assignment",
      label: "Item assignment",
      note: "Worksheet system block; depends on Orders (0032/0033).",
    },
    {
      status: "forward_seam",
      seam: "submit_action",
      label: "Submit changes / request action",
      note: "Worksheet hybrid action; depends on Orders (0032/0033).",
    },
  ],
  order_email: [
    {
      status: "enforced",
      kind: "order_button",
      label: "Open order worksheet action",
    },
    {
      status: "forward_seam",
      seam: "order_status_summary",
      label: "Order status summary",
      note: "Order status block; depends on Orders (0032/0033).",
    },
  ],
};

/** All required blocks (enforced + forward-seam) for a template type. */
export const listRequiredBlocks = (
  templateType: TemplateType,
): readonly RequiredBlock[] => REQUIRED_BLOCKS_BY_TYPE[templateType];

/** The block kinds whose presence is enforced at document-validation time. */
export const listEnforcedRequiredKinds = (
  templateType: TemplateType,
): BlockKind[] =>
  REQUIRED_BLOCKS_BY_TYPE[templateType].flatMap((entry) =>
    entry.status === "enforced" ? [entry.kind] : [],
  );
