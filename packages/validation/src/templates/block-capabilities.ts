import { type BlockCategory, getBlockCategory } from "./block-categories";
import type { BlockKind } from "./block-registry";

/**
 * Per-block affordance flags — what a user may do with a block in the editor.
 *
 * Distinct from the render-classification `BlockCapability`
 * (static/container/dynamic_placeholder/future) in block-registry.ts: that
 * describes how a block resolves at render time; this describes editor
 * affordances and is enforced server-side (the UI enabling/disabling an
 * affordance is convenience only).
 */
export type BlockCapabilities = {
  removable: boolean;
  movable: boolean;
  duplicateable: boolean;
  contentEditable: boolean;
  titleEditable: boolean;
  styleEditable: boolean;
  visibilityEditable: boolean;
  actionEditable: boolean;
};

/**
 * Category baselines. Type-level gating (visibility rules per surface,
 * required-block removable locks) and per-definition overrides are applied by
 * `resolveBlockCapabilities` in template-definitions.ts.
 */
export const CATEGORY_DEFAULT_CAPABILITIES: Record<
  BlockCategory,
  BlockCapabilities
> = {
  system: {
    removable: false,
    movable: true,
    duplicateable: false,
    contentEditable: false,
    titleEditable: false,
    styleEditable: true,
    visibilityEditable: false,
    actionEditable: false,
  },
  editable: {
    removable: true,
    movable: true,
    duplicateable: true,
    contentEditable: true,
    titleEditable: true,
    styleEditable: true,
    visibilityEditable: true,
    actionEditable: false,
  },
  hybrid: {
    removable: false,
    movable: true,
    duplicateable: false,
    contentEditable: false,
    titleEditable: true, // the action label
    styleEditable: true,
    visibilityEditable: false,
    actionEditable: false, // the action URL is server-managed
  },
};

/** Sparse per-kind deviations from the category baseline. */
export const BLOCK_CAPABILITY_OVERRIDES: Partial<
  Record<BlockKind, Partial<BlockCapabilities>>
> = {
  // A divider has no content or title to edit.
  divider: { contentEditable: false, titleEditable: false },
  // Author-owned destinations (the freeform link/button counterparts to the
  // hybrid action buttons — the author sets the href).
  button: { actionEditable: true },
  link_block: { actionEditable: true },
  map_link: { actionEditable: true },
  // The visibility wrapper is structural; duplicating it is not offered.
  conditional_content: { duplicateable: false },
  // The event header keeps the system baseline: movable (authors can reorder it)
  // but never removable or duplicable. The render path resolves it in place, so
  // its position is the author's to set.
};

/**
 * Type-independent capabilities for a block kind: the category baseline merged
 * with any per-kind override. Type-aware resolution (visibility gating,
 * required-block removable locks, per-definition overrides) is
 * `resolveBlockCapabilities` in template-definitions.ts.
 */
export const resolveBaseBlockCapabilities = (
  kind: BlockKind,
): BlockCapabilities => ({
  ...CATEGORY_DEFAULT_CAPABILITIES[getBlockCategory(kind)],
  ...(BLOCK_CAPABILITY_OVERRIDES[kind] ?? {}),
});
