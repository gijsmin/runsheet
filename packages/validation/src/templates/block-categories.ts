import type { BlockKind } from "./block-registry";

/**
 * Product-facing block category — distinct from the render-classification
 * `BlockCapability` in block-registry.ts (which describes how a block resolves
 * at render time: static/container/dynamic_placeholder/future):
 *
 * - `system`   — required, data-driven blocks owned by the platform (usually
 *                not removable; the user never hand-edits the values they show).
 * - `editable` — user-owned content (add / edit / reorder / duplicate / delete;
 *                visibility rules on page surfaces).
 * - `hybrid`   — locked system behavior with editable presentation, e.g. the
 *                context action buttons whose action URL is server-managed.
 */
export type BlockCategory = "system" | "editable" | "hybrid";

/**
 * Every block kind maps to exactly one category. Keying the `Record` on the full
 * `BlockKind` union makes this exhaustive — adding a kind without a category is a
 * compile error.
 */
export const BLOCK_CATEGORY_BY_KIND: Record<BlockKind, BlockCategory> = {
  // Editable, user-owned content.
  paragraph: "editable",
  heading: "editable",
  bulletList: "editable",
  orderedList: "editable",
  listItem: "editable",
  callout: "editable",
  divider: "editable",
  image: "editable",
  file_download: "editable",
  map_link: "editable",
  link_block: "editable",
  // The generic body button is editable (the author owns its destination); the
  // context action buttons below are hybrid (locked, server-managed action).
  button: "editable",
  // The editable section unit and the legacy visibility-rule wrapper are
  // user-authored structure.
  section: "editable",
  conditional_content: "editable",

  // Hybrid — locked action, editable label / style / position.
  email_button: "hybrid",
  order_button: "hybrid",

  // System — data-driven blocks resolved from event / attendee / order context.
  event_header: "system",
  attendee_table: "system",
  attendee_details: "system",
  credential_summary: "system",
  assigned_items: "system",
  confirmation_details: "system",
  order_summary: "system",
  order_items_table: "system",
  order_deadline: "system",
  partner_instructions: "system",
  deadline_notice: "system",

  // Reserved/future kinds (never insertable in v1) — categorized for
  // completeness only; they appear in no template definition.
  qr_code: "system",
  payment_summary: "system",
  calendar_invite: "system",
};

/** The product category for a block kind. */
export const getBlockCategory = (kind: BlockKind): BlockCategory =>
  BLOCK_CATEGORY_BY_KIND[kind];
