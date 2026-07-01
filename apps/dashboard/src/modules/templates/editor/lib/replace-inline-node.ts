import type { BlockNode, InlineNode } from "@runsheet/validation";

/**
 * Returns a copy of section content with one inline node (matched by reference
 * identity) replaced by `replacement`. Recurses into list items and callouts so
 * variables nested in those are reachable too. Returns the SAME array reference
 * when `target` isn't found, so callers can treat it as a no-op.
 *
 * Used for the single-click variable swap in an idle (unselected) section, where
 * there is no Tiptap editor — the swap mutates the block document directly.
 */
export const replaceInlineNode = (
  blocks: BlockNode[],
  target: InlineNode,
  replacement: InlineNode,
): BlockNode[] => {
  let changed = false;
  const next = blocks.map((block) => {
    const updated = replaceInBlock(block, target, replacement);
    if (updated !== block) changed = true;
    return updated;
  });
  return changed ? next : blocks;
};

const replaceInInline = (
  content: InlineNode[] | undefined,
  target: InlineNode,
  replacement: InlineNode,
): InlineNode[] | undefined => {
  if (!content) return content;
  let changed = false;
  const next = content.map((node) => {
    if (node === target) {
      changed = true;
      return replacement;
    }
    return node;
  });
  return changed ? next : content;
};

const replaceInBlock = (
  block: BlockNode,
  target: InlineNode,
  replacement: InlineNode,
): BlockNode => {
  switch (block.type) {
    case "paragraph":
    case "heading": {
      const content = replaceInInline(block.content, target, replacement);
      return content === block.content ? block : { ...block, content };
    }
    case "bulletList":
    case "orderedList": {
      let changed = false;
      const content = block.content.map((item) => {
        const itemContent = replaceInlineNode(
          item.content,
          target,
          replacement,
        );
        if (itemContent === item.content) return item;
        changed = true;
        return { ...item, content: itemContent };
      });
      return changed ? { ...block, content } : block;
    }
    case "callout": {
      const content = replaceInlineNode(block.content, target, replacement);
      return content === block.content ? block : { ...block, content };
    }
    default:
      return block;
  }
};
