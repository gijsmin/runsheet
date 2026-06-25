import { cn } from "@runsheet/ui/lib/utils";
import { type NodeViewProps, NodeViewWrapper } from "@tiptap/react";

/**
 * Divider block. The rule itself is 1px tall, so the node-view wraps it in a
 * taller padded band that forms a reliable click/selection hit area; the selected
 * state fills that band (neutral grey + ring) rather than a hairline ring so it
 * reads clearly. Clicking the band — or the block drag handle — selects the node.
 */
export const DividerBlockView = ({
  editor,
  getPos,
  selected,
}: NodeViewProps) => {
  // The 1px rule and its empty padding don't map back to the node under
  // ProseMirror's coordinate hit-testing (a click in the padding resolves to an
  // adjacent text position), so select the node explicitly when the band is
  // clicked — the padded band then becomes a real, reliable hit area.
  const select = () => {
    const pos = getPos();
    if (typeof pos === "number") {
      editor.chain().focus().setNodeSelection(pos).run();
    }
  };
  return (
    <NodeViewWrapper
      className={cn(
        "my-2 cursor-pointer rounded py-2",
        selected && "ring-2 ring-ring/50",
      )}
      style={selected ? { backgroundColor: "var(--tpl-token-bg)" } : undefined}
      contentEditable={false}
      onClick={select}
    >
      <hr className="border-t" style={{ borderColor: "var(--tpl-border)" }} />
    </NodeViewWrapper>
  );
};
