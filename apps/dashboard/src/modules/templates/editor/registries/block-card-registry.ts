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
