import { dynamicBlockKinds } from "@runsheet/validation";
import type { SelectedBlock } from "../core/editor-state";

/**
 * Dynamic blocks resolve their data at render time. In the editor they show a
 * placeholder, and their contextual popover is a summary + "Configure" (the full
 * form opens in a Dialog/Sheet) rather than inline controls.
 */
export const DYNAMIC_BLOCK_KINDS: ReadonlySet<string> = new Set(
  dynamicBlockKinds,
);

/**
 * Static blocks whose configuration is small enough to live fully inline in the
 * contextual popover. `paragraph`/`heading` carry no fields (actions only) and
 * only ever surface on an explicit NodeSelection — never while typing.
 */
export const SIMPLE_CONFIGURABLE_BLOCK_KINDS: ReadonlySet<string> = new Set([
  "callout",
  "button",
  "email_button",
  "order_button",
  "image",
  "file_download",
  "map_link",
  "divider",
  "heading",
  "paragraph",
]);

/**
 * Static blocks with multi-field forms in `BlockConfigPanel`, rendered inline in
 * the toolbar (desktop) and Sheet (mobile). `callout` is NOT here — it has its
 * own minimal tone-only bar ({@link CalloutToneSelect}); divider/heading/
 * paragraph have no fields (actions only).
 */
export const BLOCKS_WITH_INLINE_FIELDS: ReadonlySet<string> = new Set([
  "button",
  "email_button",
  "order_button",
  "image",
  "file_download",
  "map_link",
]);

/**
 * Container blocks wrap other blocks and govern whether they show. Their config
 * (the visibility rules) opens in the surface; their body stays editable.
 */
export const CONTAINER_BLOCK_KINDS: ReadonlySet<string> = new Set([
  "conditional_content",
]);

/** A dynamic (render-time) block — uses popover summary + Configure. */
export const isComplexBlock = (kind: string): boolean =>
  DYNAMIC_BLOCK_KINDS.has(kind);

/** A container block (wraps editable children + has visibility rules). */
export const isContainerBlock = (kind: string): boolean =>
  CONTAINER_BLOCK_KINDS.has(kind);

/** A static block configured inline in the popover. */
export const isSimpleConfigurableBlock = (kind: string): boolean =>
  SIMPLE_CONFIGURABLE_BLOCK_KINDS.has(kind);

/** A static block that renders editable fields (not just action buttons). */
export const hasInlineConfigFields = (kind: string): boolean =>
  BLOCKS_WITH_INLINE_FIELDS.has(kind);

/**
 * Whether a block has any configuration form to open — dynamic config or inline
 * static fields. Drives the "Configure" affordance (mobile bar) and gates the
 * config surface; divider/heading/paragraph have none.
 */
export const hasConfigurationForm = (kind: string): boolean =>
  isComplexBlock(kind) || hasInlineConfigFields(kind) || isContainerBlock(kind);

/**
 * Whether a selection should surface the contextual block UI (desktop popover /
 * mobile docked bar). The rule keeps normal text editing quiet:
 * - dynamic and atom/static blocks open only on an explicit NodeSelection;
 * - `callout` also opens while the cursor is inside it (it has no atom click
 *   affordance) — the popover is non-focus-stealing so typing is uninterrupted;
 * - plain `paragraph`/`heading`/list typing (a text selection) never opens it.
 */
export const isConfigurableSelection = (
  selected: SelectedBlock | null,
): boolean => {
  if (!selected) return false;
  const { kind, selectionType } = selected;
  // Inline variable tokens are selected as nodes (clicking the pill).
  if (kind === "variable") return selectionType === "node";
  if (isComplexBlock(kind)) return selectionType === "node";
  if (kind === "callout") return true;
  // Container: only on an explicit node selection (clicking the header/border),
  // never while typing inside it — keeps editing the body quiet.
  if (isContainerBlock(kind)) return selectionType === "node";
  if (isSimpleConfigurableBlock(kind)) return selectionType === "node";
  return false;
};
