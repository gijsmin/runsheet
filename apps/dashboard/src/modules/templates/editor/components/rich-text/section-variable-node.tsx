import { mergeAttributes, Node } from "@tiptap/core";
import {
  type NodeViewProps,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from "@tiptap/react";
import { VARIABLE_PILL_STYLE } from "../../lib/editor-control-styles";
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
      className="mx-0.5 inline-flex select-none items-center rounded-sm border px-1 align-baseline font-medium font-mono text-[0.95em]"
      style={VARIABLE_PILL_STYLE}
    >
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
