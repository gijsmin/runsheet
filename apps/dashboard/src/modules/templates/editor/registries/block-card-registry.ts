import type { TranslationKey } from "@runsheet/i18n";
import {
  type BlockKind,
  type BlockNode,
  getBlockCategory,
} from "@runsheet/validation";

/**
 * Which canvas group a top-level block renders in:
 * - `system` → "System · required" (system data blocks + hybrid action blocks),
 * - `editable` → the editable sections group (drag to reorder).
 */
export type CardGroup = "system" | "editable";

export const blockCardGroup = (kind: BlockNode["type"]): CardGroup =>
  getBlockCategory(kind) === "editable" ? "editable" : "system";

/** The i18n key for a block kind's label (`templates.blocks.<kind>`). */
export const blockLabelKey = (kind: BlockKind): TranslationKey =>
  `templates.blocks.${kind}`;

/**
 * An author-set card title that overrides the generic kind label — a section's
 * title or the general-information block's heading — or `null` when none is set
 * (the caller falls back to the kind label / "Untitled section").
 */
export const blockTitleOverride = (node: BlockNode): string | null => {
  if (node.type === "section") return node.attrs.title?.trim() || null;
  if (node.type === "attendee_details") {
    // Dynamic-block attrs are untyped (`Record<string, unknown>`); read the
    // author heading defensively.
    const heading = node.attrs.heading;
    return typeof heading === "string" ? heading.trim() || null : null;
  }
  return null;
};
