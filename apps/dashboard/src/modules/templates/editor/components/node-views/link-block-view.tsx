import { cn } from "@runsheet/ui/lib/utils";
import { type NodeViewProps, NodeViewWrapper } from "@tiptap/react";
import { LinkIcon } from "lucide-react";
import { str } from "../../lib/node-attrs";

/**
 * Standalone link block: an authoring chip showing the link label (or href) as
 * accent-coloured link text in an outlined pill — distinct from the filled,
 * preset-destination button. The freeform counterpart to the button.
 */
export const LinkBlockView = ({ node, selected }: NodeViewProps) => {
  const label = str(node.attrs.label) || str(node.attrs.href) || "Link";
  return (
    <NodeViewWrapper
      className={cn("my-2 flex", selected && "rounded ring-2 ring-ring/50")}
      contentEditable={false}
    >
      <span
        className="inline-flex select-none items-center gap-1.5 rounded-md border px-3 py-1.5 font-medium text-sm underline"
        style={{ borderColor: "var(--tpl-border)", color: "var(--tpl-accent)" }}
      >
        <LinkIcon className="size-4" aria-hidden="true" />
        {label}
      </span>
    </NodeViewWrapper>
  );
};
