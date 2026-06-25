import { cn } from "@runsheet/ui/lib/utils";
import { type NodeViewProps, NodeViewWrapper } from "@tiptap/react";
import { str } from "../../lib/node-attrs";

/** Static button block (generic / email / order variants share this view). */
export const ButtonBlockView = ({ node, selected }: NodeViewProps) => {
  const label = str(node.attrs.label) || "Button";
  return (
    <NodeViewWrapper
      className={cn("my-2 flex", selected && "rounded ring-2 ring-ring/50")}
      contentEditable={false}
    >
      <span
        className="inline-flex select-none items-center rounded-md px-3 py-1.5 font-medium text-sm"
        style={{
          backgroundColor: "var(--tpl-accent)",
          color: "var(--tpl-content-bg)",
        }}
      >
        {label}
      </span>
    </NodeViewWrapper>
  );
};
