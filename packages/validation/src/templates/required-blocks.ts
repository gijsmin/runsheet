import type { BlockKind } from "./block-registry";
import type { TemplateType } from "./enums";

/**
 * A required block per template type.
 *
 * - `enforced` requirements name an existing block kind and are validated at
 *   document time (`validateAgainstTemplateDefinition`).
 */
export type RequiredBlock = {
  status: "enforced";
  kind: BlockKind;
  label: string;
};

export const REQUIRED_BLOCKS_BY_TYPE: Record<
  TemplateType,
  readonly RequiredBlock[]
> = {
  briefing_page: [
    {
      status: "enforced",
      kind: "event_header",
      label: "Event header",
    },
    {
      status: "enforced",
      kind: "attendee_details",
      label: "General information",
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
    { status: "enforced", kind: "order_header", label: "Order header" },
    {
      status: "enforced",
      kind: "order_attendee_entry",
      label: "Crew entry",
    },
    {
      status: "enforced",
      kind: "order_attendee_overview",
      label: "Crew overview",
    },
    {
      status: "enforced",
      kind: "order_item_requests",
      label: "Item requests",
    },
    { status: "enforced", kind: "order_submit", label: "Submit" },
    {
      status: "enforced",
      kind: "order_change_requests",
      label: "Change requests",
    },
  ],
  order_email: [],
};

/** All required blocks (enforced + forward-seam) for a template type. */
export const listRequiredBlocks = (
  templateType: TemplateType,
): readonly RequiredBlock[] => REQUIRED_BLOCKS_BY_TYPE[templateType];

/** The block kinds whose presence is enforced at document-validation time. */
export const listEnforcedRequiredKinds = (
  templateType: TemplateType,
): BlockKind[] =>
  REQUIRED_BLOCKS_BY_TYPE[templateType].map((entry) => entry.kind);
