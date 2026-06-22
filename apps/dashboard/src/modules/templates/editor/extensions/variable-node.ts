import { mergeAttributes, Node } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { VariablePillView } from "../components/node-views";

/** Inline atom storing a variable reference (`scope`/`key`) only. */
export const VariableNode = Node.create({
  name: "variable",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      scope: { default: "" },
      key: { default: "" },
    };
  },

  parseHTML() {
    return [{ tag: "span[data-variable]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes, { "data-variable": "" })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(VariablePillView);
  },
});
