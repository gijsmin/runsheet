import { cn } from "@runsheet/ui/lib/utils";
import {
  NodeViewContent,
  type NodeViewProps,
  NodeViewWrapper,
} from "@tiptap/react";
import { str } from "../../lib/node-attrs";

const CALLOUT_TONE: Record<string, string> = {
  info: "border-status-blue/40 bg-status-blue-soft",
  success: "border-status-green/40 bg-status-green-soft",
  warning: "border-status-yellow/40 bg-status-yellow-soft",
  danger: "border-status-red/40 bg-status-red-soft",
};

/** Callout block: tone-styled container with editable children. */
export const CalloutBlockView = ({ node }: NodeViewProps) => {
  const tone = str(node.attrs.tone) || "info";
  return (
    <NodeViewWrapper
      className={cn(
        "my-2 rounded-lg border px-3 py-2 text-sm",
        CALLOUT_TONE[tone] ?? CALLOUT_TONE.info,
      )}
    >
      <NodeViewContent />
    </NodeViewWrapper>
  );
};
