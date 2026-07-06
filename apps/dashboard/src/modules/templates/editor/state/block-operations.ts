import {
  type BlockNode,
  resolveBlockCapabilities,
  type TemplateType,
} from "@runsheet/validation";
import type { EditorBlock } from "./editor-block";

/**
 * Pure, capability-gated operations over the top-level block array. Every
 * mutation consults `resolveBlockCapabilities` and returns the **same array
 * reference** (a no-op) when the block's capabilities for the template type
 * forbid it — mirroring the server, which is authoritative. Disallowed UI
 * affordances are convenience only. Returning the same reference on a no-op lets
 * callers skip a spurious dirty/onChange.
 */

const capabilities = (block: EditorBlock, templateType: TemplateType) =>
  resolveBlockCapabilities(block.node.type, templateType);

const indexOf = (blocks: readonly EditorBlock[], id: string): number =>
  blocks.findIndex((block) => block.id === id);

/** Replaces a block's node in place (content / attr edit; always permitted). */
export const replaceNode = (
  blocks: EditorBlock[],
  id: string,
  node: BlockNode,
): EditorBlock[] =>
  blocks.map((block) => (block.id === id ? { ...block, node } : block));

/** Inserts a block after `afterId` (or at the end when `afterId` is null). */
export const insertAfter = (
  blocks: EditorBlock[],
  afterId: string | null,
  block: EditorBlock,
): EditorBlock[] => {
  if (afterId === null) return [...blocks, block];
  const index = indexOf(blocks, afterId);
  if (index === -1) return [...blocks, block];
  return [...blocks.slice(0, index + 1), block, ...blocks.slice(index + 1)];
};

/** Removes a block if its capabilities allow it; otherwise a no-op. */
export const removeBlock = (
  blocks: EditorBlock[],
  id: string,
  templateType: TemplateType,
): EditorBlock[] => {
  const block = blocks.find((candidate) => candidate.id === id);
  if (!block || !capabilities(block, templateType).removable) return blocks;
  return blocks.filter((candidate) => candidate.id !== id);
};

/** Duplicates a block in place (deep clone, fresh id) if allowed. */
export const duplicateBlock = (
  blocks: EditorBlock[],
  id: string,
  newId: string,
  templateType: TemplateType,
): EditorBlock[] => {
  const index = indexOf(blocks, id);
  const block = blocks[index];
  if (!block || !capabilities(block, templateType).duplicateable) return blocks;
  const copy: EditorBlock = { id: newId, node: structuredClone(block.node) };
  return [...blocks.slice(0, index + 1), copy, ...blocks.slice(index + 1)];
};

/**
 * Moves a block one slot up/down. No-op when the block is not movable, when it
 * would fall off either end, or when the neighbor it would swap with is itself
 * not movable (keeps pinned system blocks anchored).
 */
export const moveBlock = (
  blocks: EditorBlock[],
  id: string,
  direction: "up" | "down",
  templateType: TemplateType,
): EditorBlock[] => {
  const index = indexOf(blocks, id);
  const block = blocks[index];
  if (!block || !capabilities(block, templateType).movable) return blocks;
  const targetIndex = direction === "up" ? index - 1 : index + 1;
  const neighbor = blocks[targetIndex];
  if (!neighbor || !capabilities(neighbor, templateType).movable) return blocks;
  const next = blocks.slice();
  next[index] = neighbor;
  next[targetIndex] = block;
  return next;
};

/**
 * Reorders blocks to match a provided id order (drag-and-drop). Ids not present
 * are ignored; blocks omitted from `orderedIds` keep their relative order at the
 * end. When a template type is provided, non-movable blocks keep their original
 * slots and the reordered movable blocks flow around them.
 */
export const reorderByIds = (
  blocks: EditorBlock[],
  orderedIds: readonly string[],
  templateType?: TemplateType,
): EditorBlock[] => {
  const byId = new Map(blocks.map((block) => [block.id, block]));
  const reordered: EditorBlock[] = [];
  for (const id of orderedIds) {
    const block = byId.get(id);
    if (block) {
      reordered.push(block);
      byId.delete(id);
    }
  }
  for (const block of blocks) if (byId.has(block.id)) reordered.push(block);
  if (!templateType) return reordered;

  const movable = reordered.filter(
    (block) => capabilities(block, templateType).movable,
  );
  return blocks.map((block) =>
    capabilities(block, templateType).movable
      ? (movable.shift() ?? block)
      : block,
  );
};
