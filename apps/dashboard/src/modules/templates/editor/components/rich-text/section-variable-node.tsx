import { mergeAttributes, Node } from "@tiptap/core";
import {
  type NodeViewProps,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from "@tiptap/react";
import { BracesIcon } from "lucide-react";
import { humanizeVariableKey } from "./variable-label";

/**
 * The section editor's inline variable token — a self-contained copy of the
 * domain `variable` node (same `scope`/`key` attrs and node name, so it round-
 * trips to the strict TemplateDocument), but with a context-free pill view so it
 * works inside the per-section editor without the legacy editor provider.
 */
const SectionVariablePill = ({ node }: NodeViewProps) => {
  const key = typeof node.attrs.key === "string" ? node.attrs.key : "";
  const scope = typeof node.attrs.scope === "string" ? node.attrs.scope : "";
  return (
    <NodeViewWrapper
      as="span"
      data-variable=""
      contentEditable={false}
      className="mx-0.5 inline-flex select-none items-center gap-1 rounded-sm border border-brand/20 bg-brand-soft px-1 align-baseline font-medium text-[0.95em] text-brand-soft-fg"
    >
      <BracesIcon className="size-[0.85em] shrink-0" aria-hidden="true" />
      {humanizeVariableKey(key) || scope || "Variable"}
    </NodeViewWrapper>
  );
};

export const SectionVariableNode = Node.create({
  name: "variable",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return { scope: { default: "" }, key: { default: "" } };
  },

  parseHTML() {
    return [{ tag: "span[data-variable]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes, { "data-variable": "" })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(SectionVariablePill);
  },
});
